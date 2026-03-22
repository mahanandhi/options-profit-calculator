const assert = require('assert');
global.BlackScholes = require('./blackscholes');
const BlackScholes = global.BlackScholes;
const Strategies = require('./strategies');

function approxEqual(actual, expected, tolerance = 1e-6) {
    assert.ok(
        Math.abs(actual - expected) <= tolerance,
        `Expected ${actual} to be within ${tolerance} of ${expected}`
    );
}

function testBlackScholesParity() {
    const S = 100;
    const K = 100;
    const T = 30 / 365;
    const r = 0.05;
    const sigma = 0.2;

    const call = BlackScholes.callPrice(S, K, T, r, sigma);
    const put = BlackScholes.putPrice(S, K, T, r, sigma);
    const parity = S - (K * Math.exp(-r * T));

    approxEqual(call - put, parity, 1e-6);
}

function testCalendarLegRetainsTimeValue() {
    const S = 100;
    const T = 30 / 365;
    const r = 0.05;
    const sigma = 0.25;
    const premium = BlackScholes.callPrice(S, 100, 60 / 365, r, sigma);
    const remainingValue = BlackScholes.callPrice(S, 100, 30 / 365, r, sigma);

    const leg = {
        type: 'call',
        position: 'long',
        strike: 100,
        premium,
        quantity: 1,
        daysOffset: 30
    };

    const pnl = Strategies.calculateLegPnL(leg, S, S, T, r, sigma);
    approxEqual(pnl, (remainingValue - premium) * 100, 1e-6);
}

function testRiskDetection() {
    const S = 100;
    const T = 30 / 365;
    const r = 0.05;
    const sigma = 0.3;

    const nakedCall = [{
        type: 'call',
        position: 'short',
        strike: 105,
        premium: BlackScholes.callPrice(S, 105, T, r, sigma),
        quantity: 1
    }];

    const coveredCall = [
        { type: 'stock', position: 'long', quantity: 100 },
        {
            type: 'call',
            position: 'short',
            strike: 105,
            premium: BlackScholes.callPrice(S, 105, T, r, sigma),
            quantity: 1
        }
    ];

    const longCall = [{
        type: 'call',
        position: 'long',
        strike: 100,
        premium: BlackScholes.callPrice(S, 100, T, r, sigma),
        quantity: 1
    }];

    const nakedCallRisk = Strategies.calculateMaxProfitLoss(nakedCall, S, T, r, sigma);
    const coveredCallRisk = Strategies.calculateMaxProfitLoss(coveredCall, S, T, r, sigma);
    const longCallRisk = Strategies.calculateMaxProfitLoss(longCall, S, T, r, sigma);

    assert.strictEqual(nakedCallRisk.maxLoss, 'Unlimited');
    assert.notStrictEqual(coveredCallRisk.maxLoss, 'Unlimited');
    assert.strictEqual(longCallRisk.maxProfit, 'Unlimited');
}

function run() {
    testBlackScholesParity();
    testCalendarLegRetainsTimeValue();
    testRiskDetection();
    console.log('All tests passed.');
}

run();
