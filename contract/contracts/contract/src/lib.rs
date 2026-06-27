#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String, Symbol, token};

#[contracttype]
#[derive(Clone)]
pub struct Campaign {
    pub creator: Address,
    pub title: String,
    pub description: String,
    pub goal: i128,
    pub deadline: u64,
    pub claimed: bool,
    pub total_pledged: i128,
}

#[contracttype]
pub enum DataKey {
    Campaign(u64),
    Pledge(u64, Address),
    Counter,
    Token,
}

#[contract]
pub struct Crowdfund;

#[contractimpl]
impl Crowdfund {
    pub fn init(env: Env, token: Address) {
        assert!(!env.storage().instance().has(&DataKey::Token), "already initialized");
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::Counter, &0u64);
    }

    pub fn create(
        env: Env,
        creator: Address,
        title: String,
        description: String,
        goal: i128,
        deadline: u64,
    ) -> u64 {
        creator.require_auth();
        assert!(goal > 0, "goal must be positive");
        assert!(deadline > env.ledger().timestamp(), "deadline must be in future");

        let mut counter: u64 = env.storage().instance().get(&DataKey::Counter).unwrap();
        counter += 1;

        env.storage().instance().set(
            &DataKey::Campaign(counter),
            &Campaign {
                creator,
                title,
                description,
                goal,
                deadline,
                claimed: false,
                total_pledged: 0,
            },
        );
        env.storage().instance().set(&DataKey::Counter, &counter);

        env.events().publish((Symbol::new(&env, "create"),), (counter,));
        counter
    }

    pub fn pledge(env: Env, backer: Address, campaign_id: u64, amount: i128) {
        backer.require_auth();
        assert!(amount > 0, "amount must be positive");

        let mut campaign: Campaign =
            env.storage().instance().get(&DataKey::Campaign(campaign_id)).expect("campaign not found");
        assert!(env.ledger().timestamp() < campaign.deadline, "campaign has ended");
        assert!(!campaign.claimed, "campaign already claimed");

        campaign.total_pledged += amount;
        env.storage().instance().set(&DataKey::Campaign(campaign_id), &campaign);

        let pledge_key = DataKey::Pledge(campaign_id, backer.clone());
        let existing: i128 = env.storage().persistent().get(&pledge_key).unwrap_or(0);
        env.storage().persistent().set(&pledge_key, &(existing + amount));

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        token::Client::new(&env, &token).transfer(&backer, &env.current_contract_address(), &amount);

        env.events()
            .publish((Symbol::new(&env, "pledge"),), (campaign_id, backer, amount));
    }

    pub fn claim(env: Env, campaign_id: u64) {
        let campaign: Campaign =
            env.storage().instance().get(&DataKey::Campaign(campaign_id)).expect("campaign not found");
        campaign.creator.require_auth();

        assert!(env.ledger().timestamp() > campaign.deadline, "campaign still active");
        assert!(campaign.total_pledged >= campaign.goal, "goal not met");
        assert!(!campaign.claimed, "already claimed");

        let amount = campaign.total_pledged;
        let mut updated = campaign;
        updated.claimed = true;
        env.storage().instance().set(&DataKey::Campaign(campaign_id), &updated);

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        token::Client::new(&env, &token)
            .transfer(&env.current_contract_address(), &updated.creator, &amount);

        env.events().publish((Symbol::new(&env, "claim"),), (campaign_id,));
    }

    pub fn refund(env: Env, backer: Address, campaign_id: u64) {
        backer.require_auth();

        let pledge_key = DataKey::Pledge(campaign_id, backer.clone());
        let amount: i128 = env.storage().persistent().get(&pledge_key).unwrap_or(0);
        assert!(amount > 0, "no pledge found");

        let campaign: Campaign =
            env.storage().instance().get(&DataKey::Campaign(campaign_id)).expect("campaign not found");
        assert!(env.ledger().timestamp() > campaign.deadline, "campaign still active");
        assert!(campaign.total_pledged < campaign.goal, "goal was met, use claim instead");
        assert!(!campaign.claimed, "already claimed");

        env.storage().persistent().remove(&pledge_key);

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        token::Client::new(&env, &token)
            .transfer(&env.current_contract_address(), &backer, &amount);

        env.events()
            .publish((Symbol::new(&env, "refund"),), (campaign_id, backer, amount));
    }

    pub fn get_campaign(env: Env, campaign_id: u64) -> Campaign {
        env.storage().instance().get(&DataKey::Campaign(campaign_id)).expect("campaign not found")
    }

    pub fn get_pledge(env: Env, campaign_id: u64, backer: Address) -> i128 {
        env.storage().persistent().get(&DataKey::Pledge(campaign_id, backer)).unwrap_or(0)
    }

    pub fn total_campaigns(env: Env) -> u64 {
        env.storage().instance().get(&DataKey::Counter).unwrap_or(0)
    }
}

mod test;
