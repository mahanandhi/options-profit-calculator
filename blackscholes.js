/**
 * Black-Scholes Option Pricing Model
 * Calculates option prices and Greeks
 */

class BlackScholes {
    /**
     * Standard normal cumulative distribution function
     */
    static normCDF(x) {
        const a1 = 0.254829592;
        const a2 = -0.284496736;
        const a3 = 1.421413741;
        const a4 = -1.453152027;
        const a5 = 1.061405429;
        const p = 0.3275911;

        const sign = x < 0 ? -1 : 1;
        x = Math.abs(x) / Math.sqrt(2);

        const t = 1.0 / (1.0 + p * x);
        const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

        return 0.5 * (1.0 + sign * y);
    }

    /**
     * Standard normal probability density function
     */
    static normPDF(x) {
        return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
    }

    /**
     * Calculate d1 and d2 parameters
     */
    static calcD1D2(S, K, T, r, sigma) {
        const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
        const d2 = d1 - sigma * Math.sqrt(T);
        return { d1, d2 };
    }

    /**
     * Calculate call option price
     * @param {number} S - Current stock price
     * @param {number} K - Strike price
     * @param {number} T - Time to expiration (in years)
     * @param {number} r - Risk-free interest rate (decimal)
     * @param {number} sigma - Volatility (decimal)
     */
    static callPrice(S, K, T, r, sigma) {
        if (T <= 0) {
            return Math.max(0, S - K);
        }
        const { d1, d2 } = this.calcD1D2(S, K, T, r, sigma);
        return S * this.normCDF(d1) - K * Math.exp(-r * T) * this.normCDF(d2);
    }

    /**
     * Calculate put option price
     */
    static putPrice(S, K, T, r, sigma) {
        if (T <= 0) {
            return Math.max(0, K - S);
        }
        const { d1, d2 } = this.calcD1D2(S, K, T, r, sigma);
        return K * Math.exp(-r * T) * this.normCDF(-d2) - S * this.normCDF(-d1);
    }

    /**
     * Calculate option price based on type
     */
    static optionPrice(S, K, T, r, sigma, type) {
        return type === 'call' ? this.callPrice(S, K, T, r, sigma) : this.putPrice(S, K, T, r, sigma);
    }

    /**
     * Calculate Delta
     * Measures rate of change of option value with respect to stock price
     */
    static delta(S, K, T, r, sigma, type) {
        if (T <= 0) {
            if (type === 'call') return S > K ? 1 : 0;
            return S < K ? -1 : 0;
        }
        const { d1 } = this.calcD1D2(S, K, T, r, sigma);
        return type === 'call' ? this.normCDF(d1) : this.normCDF(d1) - 1;
    }

    /**
     * Calculate Gamma
     * Measures rate of change of delta
     */
    static gamma(S, K, T, r, sigma) {
        if (T <= 0) return 0;
        const { d1 } = this.calcD1D2(S, K, T, r, sigma);
        return this.normPDF(d1) / (S * sigma * Math.sqrt(T));
    }

    /**
     * Calculate Theta
     * Measures time decay (per day)
     */
    static theta(S, K, T, r, sigma, type) {
        if (T <= 0) return 0;
        const { d1, d2 } = this.calcD1D2(S, K, T, r, sigma);
        const sqrtT = Math.sqrt(T);

        const term1 = -(S * this.normPDF(d1) * sigma) / (2 * sqrtT);

        if (type === 'call') {
            const term2 = r * K * Math.exp(-r * T) * this.normCDF(d2);
            return (term1 - term2) / 365; // Per day
        } else {
            const term2 = r * K * Math.exp(-r * T) * this.normCDF(-d2);
            return (term1 + term2) / 365; // Per day
        }
    }

    /**
     * Calculate Vega
     * Measures sensitivity to volatility (per 1% change)
     */
    static vega(S, K, T, r, sigma) {
        if (T <= 0) return 0;
        const { d1 } = this.calcD1D2(S, K, T, r, sigma);
        return (S * this.normPDF(d1) * Math.sqrt(T)) / 100; // Per 1% change in IV
    }

    /**
     * Calculate Rho
     * Measures sensitivity to interest rate (per 1% change)
     */
    static rho(S, K, T, r, sigma, type) {
        if (T <= 0) return 0;
        const { d2 } = this.calcD1D2(S, K, T, r, sigma);

        if (type === 'call') {
            return (K * T * Math.exp(-r * T) * this.normCDF(d2)) / 100;
        } else {
            return -(K * T * Math.exp(-r * T) * this.normCDF(-d2)) / 100;
        }
    }

    /**
     * Calculate all Greeks for an option
     */
    static allGreeks(S, K, T, r, sigma, type) {
        return {
            price: this.optionPrice(S, K, T, r, sigma, type),
            delta: this.delta(S, K, T, r, sigma, type),
            gamma: this.gamma(S, K, T, r, sigma),
            theta: this.theta(S, K, T, r, sigma, type),
            vega: this.vega(S, K, T, r, sigma),
            rho: this.rho(S, K, T, r, sigma, type)
        };
    }

    /**
     * Calculate implied volatility using Newton-Raphson method
     */
    static impliedVolatility(optionPrice, S, K, T, r, type, maxIterations = 100, tolerance = 0.0001) {
        let sigma = 0.3; // Initial guess

        for (let i = 0; i < maxIterations; i++) {
            const price = this.optionPrice(S, K, T, r, sigma, type);
            const vega = this.vega(S, K, T, r, sigma) * 100; // Undo per-1% scaling

            if (Math.abs(vega) < 1e-10) break;

            const diff = optionPrice - price;
            if (Math.abs(diff) < tolerance) break;

            sigma += diff / vega;

            // Keep sigma in reasonable bounds
            sigma = Math.max(0.01, Math.min(5, sigma));
        }

        return sigma;
    }

    /**
     * Calculate probability of profit at expiration
     */
    static probabilityOfProfit(S, breakeven, T, r, sigma, direction) {
        if (T <= 0) {
            if (direction === 'above') return S > breakeven ? 1 : 0;
            return S < breakeven ? 1 : 0;
        }

        // Calculate probability that stock will be above/below breakeven at expiration
        const d2 = (Math.log(S / breakeven) + (r - 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));

        if (direction === 'above') {
            return this.normCDF(d2);
        } else {
            return this.normCDF(-d2);
        }
    }

    /**
     * Calculate probability distribution at expiration
     */
    static priceDistribution(S, T, r, sigma, numPoints = 100) {
        const prices = [];
        const probabilities = [];

        // Calculate price range (3 standard deviations)
        const stdDev = S * sigma * Math.sqrt(T);
        const drift = S * Math.exp((r - 0.5 * sigma * sigma) * T);
        const minPrice = Math.max(0.01, drift - 3 * stdDev);
        const maxPrice = drift + 3 * stdDev;

        const step = (maxPrice - minPrice) / numPoints;

        for (let price = minPrice; price <= maxPrice; price += step) {
            prices.push(price);
            // Log-normal probability density
            const x = Math.log(price / S);
            const mean = (r - 0.5 * sigma * sigma) * T;
            const std = sigma * Math.sqrt(T);
            const prob = Math.exp(-0.5 * Math.pow((x - mean) / std, 2)) / (price * std * Math.sqrt(2 * Math.PI));
            probabilities.push(prob);
        }

        return { prices, probabilities };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BlackScholes;
}
