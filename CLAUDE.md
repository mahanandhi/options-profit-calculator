# CLAUDE.md

This file provides guidance to Claude Code when working with this project.

## Project Overview

A comprehensive options profit calculator web application that helps traders visualize potential returns and analyze options strategies before executing trades. Features live stock data, P&L charts, and support for 20+ trading strategies.

## Tech Stack

- HTML5
- CSS3 (external stylesheet with dark mode support)
- Vanilla JavaScript (ES6+)
- Chart.js for data visualization
- Black-Scholes pricing model for options valuation

## Project Structure

```
/Users/kiran/options-profit-calculator/
├── CLAUDE.md           # Project documentation
├── index.html          # Main application page
├── styles.css          # Application styles
├── blackscholes.js     # Options pricing engine (Black-Scholes model)
├── strategies.js       # Strategy definitions and calculations
└── app.js              # Main application logic
```

## Features

### Strategy Support
- **Basic Strategies (6):** Long Call, Long Put, Covered Call, Cash Secured Put, Naked Call, Naked Put
- **Spread Strategies (6):** Bull Call Spread, Bear Put Spread, Bull Put Spread, Bear Call Spread, Calendar Spread, Diagonal Spread
- **Advanced Strategies (8):** Iron Condor, Iron Butterfly, Long Straddle, Long Strangle, Short Straddle, Short Strangle, Butterfly Spread, Collar
- **Custom Strategy Builder:** Build multi-leg strategies with up to 8 legs

### Analysis Tools
- Real-time P&L calculations at expiration
- Time decay visualization over holding period
- Price probability distribution
- Stock vs Options comparison table
- Option Finder tool for optimal strike selection

### Greeks Calculation
- Delta, Gamma, Theta, Vega, Rho
- Combined Greeks for multi-leg strategies

### Live Data
- Stock quote lookup via Yahoo Finance (with CORS proxy fallback)
- Automatic implied volatility estimation
- Demo data mode when API unavailable

## Core Modules

### blackscholes.js
Implements the Black-Scholes option pricing model:
- `callPrice()` / `putPrice()` - Option pricing
- `delta()`, `gamma()`, `theta()`, `vega()`, `rho()` - Greeks calculation
- `impliedVolatility()` - IV calculation using Newton-Raphson
- `probabilityOfProfit()` - Statistical probability analysis
- `priceDistribution()` - Log-normal price distribution

### strategies.js
Defines all trading strategies and P&L calculations:
- Strategy definitions with leg configurations
- `calculateLegPnL()` - Single leg P&L
- `calculateStrategyPnL()` - Total strategy P&L
- `findBreakEvens()` - Break-even point detection
- `calculateMaxProfitLoss()` - Risk/reward analysis
- `calculateStrategyGreeks()` - Combined Greeks
- `generateComparisonTable()` - Stock vs options comparison

### app.js
Main application controller:
- UI initialization and event handling
- Stock data fetching and display
- Chart rendering with Chart.js
- Strategy selection and leg management
- Option Finder implementation

## Development

Open `index.html` directly in a browser - no build step required.

```bash
# Open in default browser (macOS)
open index.html

# Or serve locally for development
python -m http.server 8000
```

## Deployment

Hosted on GitHub Pages:
```bash
# Push changes to trigger deployment
git add -A && git commit -m "Update" && git push
```

## Code Style

- Modular JavaScript with clear separation of concerns
- ES6+ features (classes, arrow functions, template literals)
- Descriptive function and variable names
- JSDoc-style comments for public methods
- Responsive CSS with mobile-first approach
- Dark mode support via CSS media queries

## API Notes

- Primary: Yahoo Finance via AllOrigins CORS proxy
- Fallback: Demo data with realistic values
- No API keys required for basic functionality

## Formulas Reference

### Black-Scholes Call Price
```
C = S * N(d1) - K * e^(-rT) * N(d2)
```

### Black-Scholes Put Price
```
P = K * e^(-rT) * N(-d2) - S * N(-d1)
```

Where:
- S = Current stock price
- K = Strike price
- T = Time to expiration (years)
- r = Risk-free interest rate
- σ = Volatility
- N() = Standard normal CDF
- d1 = [ln(S/K) + (r + σ²/2)T] / (σ√T)
- d2 = d1 - σ√T
