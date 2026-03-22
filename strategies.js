/**
 * Options Trading Strategies
 * Defines all supported strategies and their calculations
 */

const Strategies = {
    // Strategy definitions with leg configurations
    definitions: {
        // === BASIC STRATEGIES ===
        'long-call': {
            name: 'Long Call',
            description: 'Buy a call option. Profit when stock rises above strike + premium paid.',
            legs: [{ type: 'call', position: 'long', strikeOffset: 0 }],
            sentiment: 'bullish'
        },
        'long-put': {
            name: 'Long Put',
            description: 'Buy a put option. Profit when stock falls below strike - premium paid.',
            legs: [{ type: 'put', position: 'long', strikeOffset: 0 }],
            sentiment: 'bearish'
        },
        'covered-call': {
            name: 'Covered Call',
            description: 'Own 100 shares + sell a call. Generate income, limited upside.',
            legs: [
                { type: 'stock', position: 'long', quantity: 100 },
                { type: 'call', position: 'short', strikeOffset: 5 }
            ],
            sentiment: 'neutral-bullish'
        },
        'cash-secured-put': {
            name: 'Cash Secured Put',
            description: 'Sell a put backed by cash. Get paid to potentially buy stock lower.',
            legs: [{ type: 'put', position: 'short', strikeOffset: -5 }],
            sentiment: 'bullish'
        },
        'naked-call': {
            name: 'Naked Call',
            description: 'Sell a call without owning stock. UNLIMITED RISK if stock rises.',
            legs: [{ type: 'call', position: 'short', strikeOffset: 5 }],
            sentiment: 'bearish',
            warning: 'Unlimited loss potential'
        },
        'naked-put': {
            name: 'Naked Put',
            description: 'Sell a put without cash backing. High risk if stock plummets.',
            legs: [{ type: 'put', position: 'short', strikeOffset: -5 }],
            sentiment: 'bullish',
            warning: 'Substantial loss potential'
        },

        // === SPREAD STRATEGIES ===
        'bull-call-spread': {
            name: 'Bull Call Spread',
            description: 'Buy lower strike call, sell higher strike call. Limited risk bullish play.',
            legs: [
                { type: 'call', position: 'long', strikeOffset: 0, label: 'Long Call (Lower Strike)' },
                { type: 'call', position: 'short', strikeOffset: 10, label: 'Short Call (Higher Strike)' }
            ],
            sentiment: 'bullish'
        },
        'bear-put-spread': {
            name: 'Bear Put Spread',
            description: 'Buy higher strike put, sell lower strike put. Limited risk bearish play.',
            legs: [
                { type: 'put', position: 'long', strikeOffset: 0, label: 'Long Put (Higher Strike)' },
                { type: 'put', position: 'short', strikeOffset: -10, label: 'Short Put (Lower Strike)' }
            ],
            sentiment: 'bearish'
        },
        'bull-put-spread': {
            name: 'Bull Put Spread',
            description: 'Sell higher strike put, buy lower strike put. Credit spread, bullish.',
            legs: [
                { type: 'put', position: 'short', strikeOffset: 0, label: 'Short Put (Higher Strike)' },
                { type: 'put', position: 'long', strikeOffset: -10, label: 'Long Put (Lower Strike)' }
            ],
            sentiment: 'bullish'
        },
        'bear-call-spread': {
            name: 'Bear Call Spread',
            description: 'Sell lower strike call, buy higher strike call. Credit spread, bearish.',
            legs: [
                { type: 'call', position: 'short', strikeOffset: 0, label: 'Short Call (Lower Strike)' },
                { type: 'call', position: 'long', strikeOffset: 10, label: 'Long Call (Higher Strike)' }
            ],
            sentiment: 'bearish'
        },
        'calendar-spread': {
            name: 'Calendar Spread',
            description: 'Sell near-term option, buy longer-term option at same strike.',
            legs: [
                { type: 'call', position: 'short', strikeOffset: 0, daysOffset: 0, label: 'Short Call (Near Term)' },
                { type: 'call', position: 'long', strikeOffset: 0, daysOffset: 30, label: 'Long Call (Far Term)' }
            ],
            sentiment: 'neutral',
            hasMultipleExpirations: true
        },
        'diagonal-spread': {
            name: 'Diagonal Spread',
            description: 'Different strikes AND expirations. Combines vertical and calendar spread.',
            legs: [
                { type: 'call', position: 'short', strikeOffset: 5, daysOffset: 0, label: 'Short Call (Near, Higher)' },
                { type: 'call', position: 'long', strikeOffset: 0, daysOffset: 30, label: 'Long Call (Far, Lower)' }
            ],
            sentiment: 'neutral-bullish',
            hasMultipleExpirations: true
        },

        // === ADVANCED STRATEGIES ===
        'iron-condor': {
            name: 'Iron Condor',
            description: 'Sell OTM put spread + sell OTM call spread. Profit from low volatility.',
            legs: [
                { type: 'put', position: 'long', strikeOffset: -15, label: 'Long Put (Lowest)' },
                { type: 'put', position: 'short', strikeOffset: -5, label: 'Short Put' },
                { type: 'call', position: 'short', strikeOffset: 5, label: 'Short Call' },
                { type: 'call', position: 'long', strikeOffset: 15, label: 'Long Call (Highest)' }
            ],
            sentiment: 'neutral'
        },
        'iron-butterfly': {
            name: 'Iron Butterfly',
            description: 'Sell ATM straddle + buy OTM strangle. Max profit if stock stays at strike.',
            legs: [
                { type: 'put', position: 'long', strikeOffset: -10, label: 'Long Put (Lower)' },
                { type: 'put', position: 'short', strikeOffset: 0, label: 'Short Put (ATM)' },
                { type: 'call', position: 'short', strikeOffset: 0, label: 'Short Call (ATM)' },
                { type: 'call', position: 'long', strikeOffset: 10, label: 'Long Call (Higher)' }
            ],
            sentiment: 'neutral'
        },
        'long-straddle': {
            name: 'Long Straddle',
            description: 'Buy ATM call + ATM put. Profit from big move in either direction.',
            legs: [
                { type: 'call', position: 'long', strikeOffset: 0, label: 'Long Call (ATM)' },
                { type: 'put', position: 'long', strikeOffset: 0, label: 'Long Put (ATM)' }
            ],
            sentiment: 'volatile'
        },
        'long-strangle': {
            name: 'Long Strangle',
            description: 'Buy OTM call + OTM put. Cheaper than straddle, needs bigger move.',
            legs: [
                { type: 'call', position: 'long', strikeOffset: 5, label: 'Long Call (OTM)' },
                { type: 'put', position: 'long', strikeOffset: -5, label: 'Long Put (OTM)' }
            ],
            sentiment: 'volatile'
        },
        'short-straddle': {
            name: 'Short Straddle',
            description: 'Sell ATM call + ATM put. Profit if stock stays near strike. HIGH RISK.',
            legs: [
                { type: 'call', position: 'short', strikeOffset: 0, label: 'Short Call (ATM)' },
                { type: 'put', position: 'short', strikeOffset: 0, label: 'Short Put (ATM)' }
            ],
            sentiment: 'neutral',
            warning: 'Unlimited loss potential'
        },
        'short-strangle': {
            name: 'Short Strangle',
            description: 'Sell OTM call + OTM put. Wider profit zone than straddle. HIGH RISK.',
            legs: [
                { type: 'call', position: 'short', strikeOffset: 5, label: 'Short Call (OTM)' },
                { type: 'put', position: 'short', strikeOffset: -5, label: 'Short Put (OTM)' }
            ],
            sentiment: 'neutral',
            warning: 'Unlimited loss potential'
        },
        'butterfly': {
            name: 'Butterfly Spread',
            description: 'Buy 1 lower, sell 2 middle, buy 1 higher strike. Limited risk/reward.',
            legs: [
                { type: 'call', position: 'long', strikeOffset: -10, quantity: 1, label: 'Long Call (Lower)' },
                { type: 'call', position: 'short', strikeOffset: 0, quantity: 2, label: 'Short Call x2 (Middle)' },
                { type: 'call', position: 'long', strikeOffset: 10, quantity: 1, label: 'Long Call (Higher)' }
            ],
            sentiment: 'neutral'
        },
        'collar': {
            name: 'Collar',
            description: 'Own stock + buy put + sell call. Protect gains with limited upside.',
            legs: [
                { type: 'stock', position: 'long', quantity: 100 },
                { type: 'put', position: 'long', strikeOffset: -5, label: 'Long Put (Protection)' },
                { type: 'call', position: 'short', strikeOffset: 5, label: 'Short Call (Cap)' }
            ],
            sentiment: 'neutral'
        },

        // === CUSTOM ===
        'custom': {
            name: 'Custom Strategy',
            description: 'Build your own multi-leg strategy with up to 8 legs.',
            legs: [],
            sentiment: 'custom',
            isCustom: true
        }
    },

    /**
     * Calculate P&L for a single option leg at a given stock price
     */
    calculateLegPnL(leg, stockPrice, S, T, r, sigma) {
        const multiplier = leg.position === 'long' ? 1 : -1;
        const quantity = leg.quantity || 1;

        if (leg.type === 'stock') {
            // Stock position P&L
            return (stockPrice - S) * quantity * multiplier;
        }

        const remainingT = Math.max(0, leg.daysOffset || 0) / 365;
        const currentValue = remainingT > 0
            ? BlackScholes.optionPrice(stockPrice, leg.strike, remainingT, r, sigma, leg.type)
            : (leg.type === 'call'
                ? Math.max(0, stockPrice - leg.strike)
                : Math.max(0, leg.strike - stockPrice));

        // P&L = (Value at analysis horizon - entry price) * multiplier * 100 (contract multiplier) * quantity
        return (currentValue - leg.premium) * multiplier * 100 * quantity;
    },

    /**
     * Calculate total strategy P&L at a given stock price
     */
    calculateStrategyPnL(legs, stockPrice, S, T, r, sigma, contracts = 1) {
        let totalPnL = 0;
        for (const leg of legs) {
            totalPnL += this.calculateLegPnL(leg, stockPrice, S, T, r, sigma);
        }
        return totalPnL * contracts;
    },

    /**
     * Calculate P&L over a range of stock prices (for charting)
     */
    calculatePnLRange(legs, S, T, r, sigma, contracts = 1, numPoints = 100) {
        const prices = [];
        const pnls = [];

        // Determine price range based on strikes
        const strikes = legs.filter(l => l.type !== 'stock').map(l => l.strike);
        const minStrike = Math.min(...strikes, S);
        const maxStrike = Math.max(...strikes, S);

        const range = maxStrike - minStrike;
        const padding = Math.max(range * 0.5, S * 0.3);

        const minPrice = Math.max(0.01, minStrike - padding);
        const maxPrice = maxStrike + padding;
        const step = (maxPrice - minPrice) / numPoints;

        for (let price = minPrice; price <= maxPrice; price += step) {
            prices.push(price);
            pnls.push(this.calculateStrategyPnL(legs, price, S, T, r, sigma, contracts));
        }

        return { prices, pnls };
    },

    /**
     * Calculate P&L at different time points (for time decay visualization)
     */
    calculatePnLOverTime(legs, S, totalDays, r, sigma, contracts = 1, stockPrice = null) {
        const times = [];
        const pnls = [];
        const targetPrice = stockPrice || S;

        for (let day = 0; day <= totalDays; day++) {
            const T = (totalDays - day) / 365;
            times.push(day);

            let pnl = 0;
            for (const leg of legs) {
                if (leg.type === 'stock') {
                    pnl += (targetPrice - S) * (leg.quantity || 100) * (leg.position === 'long' ? 1 : -1);
                } else {
                    const remainingT = Math.max(T + ((leg.daysOffset || 0) / 365), 0);
                    const currentValue = remainingT > 0
                        ? BlackScholes.optionPrice(targetPrice, leg.strike, remainingT, r, sigma, leg.type)
                        : (leg.type === 'call'
                            ? Math.max(0, targetPrice - leg.strike)
                            : Math.max(0, leg.strike - targetPrice));
                    const multiplier = leg.position === 'long' ? 1 : -1;
                    const quantity = leg.quantity || 1;
                    pnl += (currentValue - leg.premium) * multiplier * 100 * quantity;
                }
            }
            pnls.push(pnl * contracts);
        }

        return { times, pnls };
    },

    /**
     * Find break-even points for a strategy
     */
    findBreakEvens(legs, S, T, r, sigma, contracts = 1) {
        const { prices, pnls } = this.calculatePnLRange(legs, S, T, r, sigma, contracts, 500);
        const breakEvens = [];

        for (let i = 1; i < pnls.length; i++) {
            // Check for sign change (crossing zero)
            if ((pnls[i - 1] < 0 && pnls[i] >= 0) || (pnls[i - 1] >= 0 && pnls[i] < 0)) {
                // Linear interpolation to find exact break-even
                const x1 = prices[i - 1];
                const x2 = prices[i];
                const y1 = pnls[i - 1];
                const y2 = pnls[i];
                const breakEven = x1 + (0 - y1) * (x2 - x1) / (y2 - y1);
                breakEvens.push(breakEven);
            }
        }

        return breakEvens;
    },

    /**
     * Calculate max profit and max loss for a strategy
     */
    calculateMaxProfitLoss(legs, S, T, r, sigma, contracts = 1) {
        const { prices, pnls } = this.calculatePnLRange(legs, S, T, r, sigma, contracts, 500);

        let maxProfit = -Infinity;
        let maxLoss = Infinity;

        for (const pnl of pnls) {
            maxProfit = Math.max(maxProfit, pnl);
            maxLoss = Math.min(maxLoss, pnl);
        }

        // Determine whether the strategy is capped on the upside by inspecting its asymptotic slope.
        const upsideSlope = legs.reduce((total, leg) => {
            const direction = leg.position === 'long' ? 1 : -1;
            const quantity = leg.quantity || 1;

            if (leg.type === 'stock') {
                return total + direction * quantity;
            }

            if (leg.type === 'call') {
                return total + direction * quantity * 100;
            }

            return total;
        }, 0);

        if (upsideSlope < 0) {
            maxLoss = -Infinity;
        }

        if (upsideSlope > 0) {
            maxProfit = Infinity;
        }

        return {
            maxProfit: isFinite(maxProfit) ? maxProfit : 'Unlimited',
            maxLoss: isFinite(maxLoss) ? maxLoss : 'Unlimited'
        };
    },

    /**
     * Calculate combined Greeks for a strategy
     */
    calculateStrategyGreeks(legs, S, T, r, sigma, contracts = 1) {
        let totalDelta = 0;
        let totalGamma = 0;
        let totalTheta = 0;
        let totalVega = 0;
        let totalRho = 0;

        for (const leg of legs) {
            const multiplier = leg.position === 'long' ? 1 : -1;
            const quantity = leg.quantity || 1;

            if (leg.type === 'stock') {
                totalDelta += quantity * multiplier;
            } else {
                const legT = Math.max(T + ((leg.daysOffset || 0) / 365), 1 / 365);
                const greeks = BlackScholes.allGreeks(S, leg.strike, legT, r, sigma, leg.type);
                totalDelta += greeks.delta * multiplier * quantity * 100;
                totalGamma += greeks.gamma * multiplier * quantity * 100;
                totalTheta += greeks.theta * multiplier * quantity * 100;
                totalVega += greeks.vega * multiplier * quantity * 100;
                totalRho += greeks.rho * multiplier * quantity * 100;
            }
        }

        return {
            delta: totalDelta * contracts,
            gamma: totalGamma * contracts,
            theta: totalTheta * contracts,
            vega: totalVega * contracts,
            rho: totalRho * contracts
        };
    },

    /**
     * Calculate probability of profit
     */
    calculateProbabilityOfProfit(legs, S, T, r, sigma) {
        const breakEvens = this.findBreakEvens(legs, S, T, r, sigma);

        if (breakEvens.length === 0) {
            // Check if always profitable or always losing
            const { pnls } = this.calculatePnLRange(legs, S, T, r, sigma, 1, 10);
            return pnls[5] > 0 ? 1.0 : 0.0;
        }

        if (breakEvens.length === 1) {
            // Single break-even - determine which side is profitable
            const testPrice = breakEvens[0] + 1;
            const pnl = this.calculateStrategyPnL(legs, testPrice, S, T, r, sigma);
            const direction = pnl > 0 ? 'above' : 'below';
            return BlackScholes.probabilityOfProfit(S, breakEvens[0], T, r, sigma, direction);
        }

        if (breakEvens.length === 2) {
            // Two break-evens (e.g., iron condor, butterfly)
            const midpoint = (breakEvens[0] + breakEvens[1]) / 2;
            const pnlAtMid = this.calculateStrategyPnL(legs, midpoint, S, T, r, sigma);

            if (pnlAtMid > 0) {
                // Profitable between the break-evens
                const probAboveLower = BlackScholes.probabilityOfProfit(S, breakEvens[0], T, r, sigma, 'above');
                const probAboveUpper = BlackScholes.probabilityOfProfit(S, breakEvens[1], T, r, sigma, 'above');
                return probAboveLower - probAboveUpper;
            } else {
                // Profitable outside the break-evens
                const probBelowLower = BlackScholes.probabilityOfProfit(S, breakEvens[0], T, r, sigma, 'below');
                const probAboveUpper = BlackScholes.probabilityOfProfit(S, breakEvens[1], T, r, sigma, 'above');
                return probBelowLower + probAboveUpper;
            }
        }

        // For more complex scenarios, use numerical integration
        return this.numericalProbabilityOfProfit(legs, S, T, r, sigma);
    },

    /**
     * Numerical probability of profit calculation
     */
    numericalProbabilityOfProfit(legs, S, T, r, sigma) {
        const { prices, probabilities } = BlackScholes.priceDistribution(S, T, r, sigma, 200);
        const step = prices[1] - prices[0];

        let probProfit = 0;
        for (let i = 0; i < prices.length; i++) {
            const pnl = this.calculateStrategyPnL(legs, prices[i], S, T, r, sigma);
            if (pnl > 0) {
                probProfit += probabilities[i] * step;
            }
        }

        return Math.min(1, Math.max(0, probProfit));
    },

    /**
     * Generate comparison table data (options vs stock)
     */
    generateComparisonTable(legs, S, T, r, sigma, contracts = 1) {
        const scenarios = [
            { name: 'Stock -20%', price: S * 0.8 },
            { name: 'Stock -10%', price: S * 0.9 },
            { name: 'Stock -5%', price: S * 0.95 },
            { name: 'Unchanged', price: S },
            { name: 'Stock +5%', price: S * 1.05 },
            { name: 'Stock +10%', price: S * 1.1 },
            { name: 'Stock +20%', price: S * 1.2 }
        ];

        // Calculate initial investment
        let optionsCost = 0;
        for (const leg of legs) {
            if (leg.type !== 'stock') {
                const multiplier = leg.position === 'long' ? 1 : -1;
                const quantity = leg.quantity || 1;
                optionsCost += leg.premium * multiplier * 100 * quantity;
            }
        }
        optionsCost *= contracts;

        const stockCost = S * 100 * contracts; // Equivalent stock position

        return scenarios.map(scenario => {
            const optionsPnL = this.calculateStrategyPnL(legs, scenario.price, S, T, r, sigma, contracts);
            const stockPnL = (scenario.price - S) * 100 * contracts;

            const optionsReturn = optionsCost !== 0 ? (optionsPnL / Math.abs(optionsCost)) * 100 : 0;
            const stockReturn = (stockPnL / stockCost) * 100;

            return {
                scenario: scenario.name,
                stockPnL: stockPnL,
                optionsPnL: optionsPnL,
                leverage: stockReturn !== 0 ? (optionsReturn / stockReturn).toFixed(2) + 'x' : 'N/A'
            };
        });
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Strategies;
}
