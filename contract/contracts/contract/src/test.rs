#![cfg(test)]

extern crate std;

use super::*;
use soroban_sdk::{token, Env, String, Address};
use soroban_sdk::testutils::{Address as _, Ledger};

fn setup_env() -> (Env, Address, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();

    let token_admin = Address::generate(&env);
    let token = env.register_stellar_asset_contract(token_admin.clone());

    let contract_id = env.register(Crowdfund, ());
    let client = CrowdfundClient::new(&env, &contract_id);

    client.init(&token);

    (env, contract_id, token, token_admin)
}

fn fund_user(env: &Env, token: &Address, to: &Address, amount: i128) {
    let sac = token::StellarAssetClient::new(env, token);
    sac.mint(to, &amount);
}

fn token_balance(env: &Env, token: &Address, addr: &Address) -> i128 {
    token::Client::new(env, token).balance(addr)
}

#[test]
fn test_initialize() {
    let env = Env::default();
    env.mock_all_auths();
    let token = env.register_stellar_asset_contract(Address::generate(&env));
    let contract_id = env.register(Crowdfund, ());
    let client = CrowdfundClient::new(&env, &contract_id);

    client.init(&token);
    assert_eq!(client.total_campaigns(), 0);

    // Initialize again should panic
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        client.init(&token);
    }));
    assert!(result.is_err());
}

#[test]
fn test_create_campaign() {
    let (env, contract_id, _token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);

    let now = env.ledger().timestamp();
    let id = client.create(
        &creator,
        &String::from_str(&env, "Save the Forest"),
        &String::from_str(&env, "Help us plant 1000 trees"),
        &1000i128,
        &(now + 1000),
    );

    assert_eq!(id, 1);
    assert_eq!(client.total_campaigns(), 1);

    let campaign = client.get_campaign(&id);
    assert_eq!(campaign.title, String::from_str(&env, "Save the Forest"));
    assert_eq!(campaign.description, String::from_str(&env, "Help us plant 1000 trees"));
    assert_eq!(campaign.goal, 1000);
    assert_eq!(campaign.deadline, now + 1000);
    assert_eq!(campaign.claimed, false);
    assert_eq!(campaign.total_pledged, 0);
    assert_eq!(campaign.creator, creator);
}

#[test]
fn test_create_campaign_fails_with_past_deadline() {
    let (env, contract_id, _token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);
    let now = env.ledger().timestamp();

    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        client.create(
            &creator,
            &String::from_str(&env, "Late"),
            &String::from_str(&env, "Already late"),
            &100i128,
            &(now - 1),
        );
    }));
    assert!(result.is_err());
}

#[test]
fn test_pledge_and_get_pledge() {
    let (env, contract_id, token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);
    let backer = Address::generate(&env);

    // Fund the backer
    fund_user(&env, &token, &backer, 2000);

    let now = env.ledger().timestamp();
    let id = client.create(
        &creator,
        &String::from_str(&env, "Fund Me"),
        &String::from_str(&env, "Need 1000 XLM"),
        &1000i128,
        &(now + 1000),
    );

    // Check initial pledge
    assert_eq!(client.get_pledge(&id, &backer), 0);

    // Pledge 500
    client.pledge(&backer, &id, &500i128);
    assert_eq!(client.get_pledge(&id, &backer), 500);

    let campaign = client.get_campaign(&id);
    assert_eq!(campaign.total_pledged, 500);

    // Pledge another 300
    client.pledge(&backer, &id, &300i128);
    assert_eq!(client.get_pledge(&id, &backer), 800);
    let campaign = client.get_campaign(&id);
    assert_eq!(campaign.total_pledged, 800);

    // Check token balance of contract
    let contract_balance = token_balance(&env, &token, &contract_id);
    assert_eq!(contract_balance, 800);
}

#[test]
fn test_multiple_backers() {
    let (env, contract_id, token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);
    let backer1 = Address::generate(&env);
    let backer2 = Address::generate(&env);

    fund_user(&env, &token, &backer1, 1000);
    fund_user(&env, &token, &backer2, 1000);

    let now = env.ledger().timestamp();
    let id = client.create(
        &creator,
        &String::from_str(&env, "Community Fund"),
        &String::from_str(&env, "Pool together"),
        &1000i128,
        &(now + 1000),
    );

    client.pledge(&backer1, &id, &400i128);
    client.pledge(&backer2, &id, &600i128);

    assert_eq!(client.get_pledge(&id, &backer1), 400);
    assert_eq!(client.get_pledge(&id, &backer2), 600);
    assert_eq!(client.get_campaign(&id).total_pledged, 1000);
}

#[test]
fn test_claim_successful_campaign() {
    let (env, contract_id, token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);
    let backer = Address::generate(&env);

    let creator_initial = token_balance(&env, &token, &creator);
    fund_user(&env, &token, &backer, 2000);

    let now = env.ledger().timestamp();
    let id = client.create(
        &creator,
        &String::from_str(&env, "Success"),
        &String::from_str(&env, "Will succeed"),
        &500i128,
        &(now + 1000),
    );

    client.pledge(&backer, &id, &500i128);

    // Jump past deadline
    env.ledger().set_timestamp(now + 2000);

    // Creator claims
    client.claim(&id);

    let campaign = client.get_campaign(&id);
    assert!(campaign.claimed);

    // Creator should have received the funds
    let creator_balance = token_balance(&env, &token, &creator);
    assert_eq!(creator_balance, creator_initial + 500);

    // Contract should have 0 balance
    let contract_balance = token_balance(&env, &token, &contract_id);
    assert_eq!(contract_balance, 0);
}

#[test]
fn test_refund_failed_campaign() {
    let (env, contract_id, token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);
    let backer = Address::generate(&env);

    let backer_initial = 2000i128;
    fund_user(&env, &token, &backer, backer_initial);

    // Backer balance before pledging
    assert_eq!(token_balance(&env, &token, &backer), backer_initial);

    let now = env.ledger().timestamp();
    let id = client.create(
        &creator,
        &String::from_str(&env, "Fail"),
        &String::from_str(&env, "Won't meet goal"),
        &1000i128,
        &(now + 1000),
    );

    // Only pledge 300, less than goal of 1000
    client.pledge(&backer, &id, &300i128);
    assert_eq!(token_balance(&env, &token, &backer), backer_initial - 300);

    // Jump past deadline
    env.ledger().set_timestamp(now + 2000);

    // Backer gets refund
    client.refund(&backer, &id);

    assert_eq!(client.get_pledge(&id, &backer), 0);
    assert_eq!(token_balance(&env, &token, &backer), backer_initial);
    assert_eq!(token_balance(&env, &token, &contract_id), 0);
}

#[test]
fn test_cannot_claim_before_deadline() {
    let (env, contract_id, token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);
    let backer = Address::generate(&env);

    fund_user(&env, &token, &backer, 1000);

    let now = env.ledger().timestamp();
    let id = client.create(
        &creator,
        &String::from_str(&env, "Early"),
        &String::from_str(&env, "Too early"),
        &100i128,
        &(now + 1000),
    );

    client.pledge(&backer, &id, &100i128);

    // Try to claim before deadline
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        client.claim(&id);
    }));
    assert!(result.is_err());
}

#[test]
fn test_cannot_pledge_after_claim() {
    let (env, contract_id, token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);
    let backer1 = Address::generate(&env);
    let backer2 = Address::generate(&env);

    fund_user(&env, &token, &backer1, 1000);
    fund_user(&env, &token, &backer2, 1000);

    let now = env.ledger().timestamp();
    let id = client.create(
        &creator,
        &String::from_str(&env, "Done"),
        &String::from_str(&env, "Already claimed"),
        &500i128,
        &(now + 1000),
    );

    client.pledge(&backer1, &id, &500i128);
    env.ledger().set_timestamp(now + 2000);
    client.claim(&id);

    // Try to pledge after claimed
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        client.pledge(&backer2, &id, &100i128);
    }));
    assert!(result.is_err());
}

#[test]
fn test_multiple_campaigns() {
    let (env, contract_id, _token, _admin) = setup_env();
    let client = CrowdfundClient::new(&env, &contract_id);
    let creator = Address::generate(&env);
    let now = env.ledger().timestamp();

    let id1 = client.create(
        &creator,
        &String::from_str(&env, "First"),
        &String::from_str(&env, "Campaign 1"),
        &100i128,
        &(now + 100),
    );
    let id2 = client.create(
        &creator,
        &String::from_str(&env, "Second"),
        &String::from_str(&env, "Campaign 2"),
        &200i128,
        &(now + 200),
    );

    assert_eq!(id1, 1);
    assert_eq!(id2, 2);
    assert_eq!(client.total_campaigns(), 2);

    let c1 = client.get_campaign(&1);
    let c2 = client.get_campaign(&2);
    assert_eq!(c1.title, String::from_str(&env, "First"));
    assert_eq!(c2.title, String::from_str(&env, "Second"));
}
