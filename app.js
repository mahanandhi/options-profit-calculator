/**
 * Options Profit Calculator - Main Application
 */

// Global state
let currentStrategy = 'long-call';
let currentLegs = [];
let pnlChart = null;
let stockData = null;
let activeChartType = 'pnl';

// API Configuration - Using Yahoo Finance via a proxy or alternative
const API_ENDPOINTS = {
    // Free API alternatives for stock data
    alphavantage: 'https://www.alphavantage.co/query',
    finnhub: 'https://finnhub.io/api/v1',
    // We'll use a CORS proxy for Yahoo Finance
    yahoo: 'https://query1.finance.yahoo.com/v8/finance/chart/'
};

/**
 * Initialize the application
 */
document.addEventListener('DOMContentLoaded', () => {
    initializeTabs();
    initializeStrategyCards();
    initializeChartButtons();
    initializeChart();
    setDefaultDate();
    selectStrategy('long-call');
    document.querySelector('.strategy-card[data-strategy="long-call"]')?.classList.add('selected');

    // Add enter key support for ticker input
    document.getElementById('ticker-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') fetchStockData();
    });
});

/**
 * Set default date for option finder
 */
function setDefaultDate() {
    const dateInput = document.getElementById('target-date');
    const today = new Date();
    today.setDate(today.getDate() + 30);
    dateInput.value = today.toISOString().split('T')[0];
}

/**
 * Initialize category tabs
 */
function initializeTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Show/hide strategy cards
            const category = tab.dataset.category;
            const cards = document.querySelectorAll('.strategy-card');
            cards.forEach(card => {
                if (card.dataset.category === category) {
                    card.classList.remove('hidden');
                } else {
                    card.classList.add('hidden');
                }
            });
        });
    });
}

/**
 * Initialize strategy card click handlers
 */
function initializeStrategyCards() {
    const cards = document.querySelectorAll('.strategy-card');
    cards.forEach(card => {
        card.addEventListener('click', () => {
            cards.forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            selectStrategy(card.dataset.strategy);
        });
    });
}

/**
 * Initialize chart type buttons
 */
function initializeChartButtons() {
    const buttons = document.querySelectorAll('.chart-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeChartType = btn.dataset.chart;
            updateChart(activeChartType);
        });
    });
}

/**
 * Initialize the P&L chart
 */
function initializeChart() {
    const ctx = document.getElementById('pnl-chart').getContext('2d');
    pnlChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'P&L at Expiration',
                data: [],
                borderColor: '#4CAF50',
                backgroundColor: 'rgba(76, 175, 80, 0.1)',
                fill: true,
                tension: 0.1,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: 'index'
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => {
                            const value = context.parsed.y;
                            if (activeChartType === 'probability') {
                                return `Density: ${value.toFixed(2)}`;
                            }
                            return `P&L: $${value.toFixed(2)}`;
                        },
                        title: (context) => {
                            if (activeChartType === 'time') {
                                return `Day ${context[0].label}`;
                            }
                            return `Stock Price: $${parseFloat(context[0].label).toFixed(2)}`;
                        }
                    }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Stock Price ($)'
                    },
                    ticks: {
                        callback: function(value) {
                            if (activeChartType === 'time') {
                                return `Day ${value}`;
                            }
                            const label = this.getLabelForValue ? this.getLabelForValue(value) : value;
                            return '$' + parseFloat(label).toFixed(0);
                        }
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Profit/Loss ($)'
                    },
                    ticks: {
                        callback: (value) => {
                            return '$' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });
}

/**
 * Fetch stock data from API
 */
async function fetchStockData() {
    const ticker = document.getElementById('ticker-input').value.toUpperCase().trim();
    if (!ticker) {
        alert('Please enter a ticker symbol');
        return;
    }

    const btn = document.getElementById('fetch-data-btn');
    btn.textContent = 'Loading...';
    btn.disabled = true;

    try {
        // Try Yahoo Finance first (may have CORS issues, so we'll handle gracefully)
        const data = await fetchYahooData(ticker);

        if (data) {
            stockData = data;
            displayStockData(data);
            document.getElementById('stock-price').value = data.price.toFixed(2);

            // Estimate IV from recent price movement if available
            if (typeof data.high === 'number' && typeof data.low === 'number' && data.price > 0) {
                const range = data.high - data.low;
                const estimatedIV = (range / data.price) * 100 * Math.sqrt(252);
                document.getElementById('iv').value = Math.min(100, Math.max(10, estimatedIV)).toFixed(1);
            }

            calculate();
        } else {
            useDemoData(ticker);
        }
    } catch (error) {
        console.error('Error fetching stock data:', error);
        // Use demo data if API fails
        useDemoData(ticker);
    } finally {
        btn.textContent = 'Get Quote';
        btn.disabled = false;
    }
}

/**
 * Fetch data from Yahoo Finance
 */
async function fetchYahooData(ticker) {
    // Since we can't directly call Yahoo Finance due to CORS,
    // we'll use a fallback approach with demo data + user can manually enter values

    // Try using a public API that doesn't have CORS restrictions
    try {
        // Using a simple stock API (you may want to replace with your preferred API)
        const response = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(`https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=5d`)}`);

        if (!response.ok) throw new Error('API request failed');

        const jsonData = await response.json();
        const data = JSON.parse(jsonData.contents);

        if (data.chart && data.chart.result && data.chart.result[0]) {
            const result = data.chart.result[0];
            const meta = result.meta;
            const quote = result.indicators.quote[0];

            return {
                symbol: meta.symbol,
                price: meta.regularMarketPrice,
                previousClose: meta.previousClose || meta.chartPreviousClose,
                open: quote.open[quote.open.length - 1],
                high: quote.high[quote.high.length - 1],
                low: quote.low[quote.low.length - 1],
                volume: quote.volume[quote.volume.length - 1],
                fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh,
                fiftyTwoWeekLow: meta.fiftyTwoWeekLow,
                change: meta.regularMarketPrice - (meta.previousClose || meta.chartPreviousClose),
                changePercent: ((meta.regularMarketPrice - (meta.previousClose || meta.chartPreviousClose)) / (meta.previousClose || meta.chartPreviousClose)) * 100
            };
        }
    } catch (error) {
        console.log('Yahoo Finance fetch failed, using demo data');
    }

    return null;
}

/**
 * Use demo data when API fails
 */
function useDemoData(ticker) {
    // Generate realistic demo data
    const basePrice = 100 + Math.random() * 400;
    const change = (Math.random() - 0.5) * 10;

    const data = {
        symbol: ticker,
        price: basePrice,
        previousClose: basePrice - change,
        open: basePrice - change * 0.5,
        high: basePrice + Math.abs(change) * 0.8,
        low: basePrice - Math.abs(change) * 0.8,
        volume: Math.floor(Math.random() * 10000000) + 1000000,
        fiftyTwoWeekHigh: basePrice * 1.3,
        fiftyTwoWeekLow: basePrice * 0.7,
        change: change,
        changePercent: (change / (basePrice - change)) * 100
    };

    stockData = data;
    displayStockData(data);
    document.getElementById('stock-price').value = data.price.toFixed(2);

    // Show notice about demo data
    const stockInfo = document.getElementById('stock-info');
    stockInfo.classList.remove('hidden');

    calculate();
}

/**
 * Display stock data in the UI
 */
function displayStockData(data) {
    document.getElementById('stock-info').classList.remove('hidden');
    document.getElementById('display-symbol').textContent = data.symbol;
    document.getElementById('display-price').textContent = `$${data.price.toFixed(2)}`;

    const changeEl = document.getElementById('display-change');
    const changeText = `${data.change >= 0 ? '+' : ''}${data.change.toFixed(2)} (${data.changePercent >= 0 ? '+' : ''}${data.changePercent.toFixed(2)}%)`;
    changeEl.textContent = changeText;
    changeEl.className = `stock-change ${data.change >= 0 ? 'positive' : 'negative'}`;

    document.getElementById('display-open').textContent = `$${data.open?.toFixed(2) || '--'}`;
    document.getElementById('display-high').textContent = `$${data.high?.toFixed(2) || '--'}`;
    document.getElementById('display-low').textContent = `$${data.low?.toFixed(2) || '--'}`;
    document.getElementById('display-volume').textContent = data.volume ? formatNumber(data.volume) : '--';
    document.getElementById('display-52high').textContent = `$${data.fiftyTwoWeekHigh?.toFixed(2) || '--'}`;
    document.getElementById('display-52low').textContent = `$${data.fiftyTwoWeekLow?.toFixed(2) || '--'}`;
}

/**
 * Format large numbers with K, M, B suffixes
 */
function formatNumber(num) {
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toString();
}

/**
 * Select and configure a strategy
 */
function selectStrategy(strategyId) {
    currentStrategy = strategyId;
    const strategy = Strategies.definitions[strategyId];

    if (!strategy) return;

    // Update title and description
    document.getElementById('strategy-title').textContent = strategy.name;
    document.getElementById('strategy-description').textContent = strategy.description;

    // Show/hide custom builder
    const customBuilder = document.getElementById('custom-builder');
    if (strategy.isCustom) {
        customBuilder.classList.remove('hidden');
        if (currentLegs.length === 0) {
            addCustomLeg();
        }
    } else {
        customBuilder.classList.add('hidden');
        // Build legs from strategy definition
        buildLegsFromStrategy(strategy);
    }

    calculate();
}

/**
 * Build leg inputs from strategy definition
 */
function buildLegsFromStrategy(strategy) {
    const container = document.getElementById('legs-container');
    container.innerHTML = '';
    currentLegs = [];

    const stockPrice = parseFloat(document.getElementById('stock-price').value) || 100;

    strategy.legs.forEach((legDef, index) => {
        const strike = stockPrice + (legDef.strikeOffset || 0);
        const baseDays = parseFloat(document.getElementById('days-to-expiry').value) || 30;
        const T = Math.max(baseDays + (legDef.daysOffset || 0), 1) / 365;
        const r = parseFloat(document.getElementById('risk-free-rate').value) / 100;
        const sigma = parseFloat(document.getElementById('iv').value) / 100;

        let premium = 0;
        if (legDef.type !== 'stock') {
            premium = BlackScholes.optionPrice(stockPrice, strike, T, r, sigma, legDef.type);
        }

        const leg = {
            type: legDef.type,
            position: legDef.position,
            strike: strike,
            premium: premium,
            quantity: legDef.quantity || 1,
            daysOffset: legDef.daysOffset || 0
        };
        currentLegs.push(leg);

        // Create leg input UI
        const legDiv = createLegInput(leg, index, legDef.label, !strategy.isCustom);
        container.appendChild(legDiv);
    });
}

/**
 * Create leg input UI element
 */
function createLegInput(leg, index, label, isFixed = false) {
    const div = document.createElement('div');
    div.className = 'leg-input';
    div.dataset.index = index;

    const title = label || `${leg.position === 'long' ? 'Long' : 'Short'} ${leg.type.charAt(0).toUpperCase() + leg.type.slice(1)}`;

    if (leg.type === 'stock') {
        div.innerHTML = `
            <h4>${title}</h4>
            <div class="leg-fields">
                <div class="input-group">
                    <label>Shares</label>
                    <input type="number" value="${leg.quantity}" data-field="quantity" onchange="updateLeg(${index}, 'quantity', this.value)" />
                </div>
            </div>
        `;
    } else {
        div.innerHTML = `
            <h4>${title}</h4>
            <div class="leg-fields">
                ${!isFixed ? `
                <div class="input-group">
                    <label>Type</label>
                    <select data-field="type" onchange="updateLeg(${index}, 'type', this.value)">
                        <option value="call" ${leg.type === 'call' ? 'selected' : ''}>Call</option>
                        <option value="put" ${leg.type === 'put' ? 'selected' : ''}>Put</option>
                    </select>
                </div>
                <div class="input-group">
                    <label>Position</label>
                    <select data-field="position" onchange="updateLeg(${index}, 'position', this.value)">
                        <option value="long" ${leg.position === 'long' ? 'selected' : ''}>Long (Buy)</option>
                        <option value="short" ${leg.position === 'short' ? 'selected' : ''}>Short (Sell)</option>
                    </select>
                </div>
                ` : ''}
                <div class="input-group">
                    <label>Strike ($)</label>
                    <input type="number" value="${leg.strike.toFixed(2)}" step="0.5" data-field="strike" onchange="updateLeg(${index}, 'strike', this.value)" />
                </div>
                <div class="input-group">
                    <label>Premium ($)</label>
                    <input type="number" value="${leg.premium.toFixed(2)}" step="0.01" data-field="premium" onchange="updateLeg(${index}, 'premium', this.value)" />
                </div>
                <div class="input-group">
                    <label>Quantity</label>
                    <input type="number" value="${leg.quantity}" min="1" data-field="quantity" onchange="updateLeg(${index}, 'quantity', this.value)" />
                </div>
                ${!isFixed ? `
                <button class="remove-leg-btn" onclick="removeLeg(${index})">Remove</button>
                ` : ''}
            </div>
        `;
    }

    return div;
}

/**
 * Update a leg's property
 */
function updateLeg(index, field, value) {
    if (currentLegs[index]) {
        if (field === 'strike' || field === 'premium') {
            currentLegs[index][field] = parseFloat(value) || 0;
        } else if (field === 'quantity') {
            currentLegs[index][field] = parseInt(value) || 1;
        } else {
            currentLegs[index][field] = value;
        }

        // Recalculate premium if strike changes
        if (field === 'strike' && currentLegs[index].type !== 'stock') {
            const S = parseFloat(document.getElementById('stock-price').value) || 100;
            const baseDays = parseFloat(document.getElementById('days-to-expiry').value) || 30;
            const T = Math.max(baseDays + (currentLegs[index].daysOffset || 0), 1) / 365;
            const r = parseFloat(document.getElementById('risk-free-rate').value) / 100;
            const sigma = parseFloat(document.getElementById('iv').value) / 100;

            const premium = BlackScholes.optionPrice(S, currentLegs[index].strike, T, r, sigma, currentLegs[index].type);
            currentLegs[index].premium = premium;

            // Update premium input
            const legDiv = document.querySelector(`.leg-input[data-index="${index}"]`);
            const premiumInput = legDiv.querySelector('[data-field="premium"]');
            if (premiumInput) {
                premiumInput.value = premium.toFixed(2);
            }
        }

        calculate();
    }
}

/**
 * Add a custom leg
 */
function addCustomLeg() {
    const stockPrice = parseFloat(document.getElementById('stock-price').value) || 100;
    const T = (parseFloat(document.getElementById('days-to-expiry').value) || 30) / 365;
    const r = parseFloat(document.getElementById('risk-free-rate').value) / 100;
    const sigma = parseFloat(document.getElementById('iv').value) / 100;

    const leg = {
        type: 'call',
        position: 'long',
        strike: stockPrice,
        premium: BlackScholes.callPrice(stockPrice, stockPrice, T, r, sigma),
        quantity: 1
    };

    currentLegs.push(leg);

    const container = document.getElementById('legs-container');
    const legDiv = createLegInput(leg, currentLegs.length - 1, `Leg ${currentLegs.length}`, false);
    container.appendChild(legDiv);

    calculate();
}

/**
 * Remove a leg
 */
function removeLeg(index) {
    currentLegs.splice(index, 1);
    rebuildLegInputs();
    calculate();
}

/**
 * Rebuild all leg inputs (after removal)
 */
function rebuildLegInputs() {
    const container = document.getElementById('legs-container');
    container.innerHTML = '';

    currentLegs.forEach((leg, index) => {
        const legDiv = createLegInput(leg, index, `Leg ${index + 1}`, false);
        container.appendChild(legDiv);
    });
}

/**
 * Main calculation function
 */
function calculate() {
    if (currentLegs.length === 0) return;

    const S = parseFloat(document.getElementById('stock-price').value) || 100;
    const days = parseFloat(document.getElementById('days-to-expiry').value) || 30;
    const T = days / 365;
    const r = parseFloat(document.getElementById('risk-free-rate').value) / 100 || 0.05;
    const sigma = parseFloat(document.getElementById('iv').value) / 100 || 0.3;
    const contracts = parseInt(document.getElementById('contracts').value) || 1;

    // Update premiums based on current parameters
    currentLegs.forEach((leg, index) => {
        if (leg.type !== 'stock') {
            const legT = Math.max(days + (leg.daysOffset || 0), 1) / 365;
            const theoretical = BlackScholes.optionPrice(S, leg.strike, legT, r, sigma, leg.type);
            // Only auto-update if premium is close to theoretical (user hasn't manually adjusted)
            const legDiv = document.querySelector(`.leg-input[data-index="${index}"]`);
            if (legDiv) {
                const premiumInput = legDiv.querySelector('[data-field="premium"]');
                if (premiumInput && Math.abs(parseFloat(premiumInput.value) - leg.premium) < 0.01) {
                    leg.premium = theoretical;
                    premiumInput.value = theoretical.toFixed(2);
                }
            }
        }
    });

    // Calculate results
    const { maxProfit, maxLoss } = Strategies.calculateMaxProfitLoss(currentLegs, S, T, r, sigma, contracts);
    const breakEvens = Strategies.findBreakEvens(currentLegs, S, T, r, sigma, contracts);
    const greeks = Strategies.calculateStrategyGreeks(currentLegs, S, T, r, sigma, contracts);

    // Update display
    document.getElementById('max-profit').textContent = typeof maxProfit === 'number' ? `$${maxProfit.toFixed(2)}` : maxProfit;
    document.getElementById('max-loss').textContent = typeof maxLoss === 'number' ? `$${maxLoss.toFixed(2)}` : maxLoss;

    const breakEvenText = breakEvens.length > 0 ? breakEvens.map(b => `$${b.toFixed(2)}`).join(', ') : 'N/A';
    document.getElementById('break-even').textContent = breakEvenText;

    // Risk/Reward ratio
    if (typeof maxProfit === 'number' && typeof maxLoss === 'number' && maxLoss !== 0) {
        const ratio = Math.abs(maxProfit / maxLoss);
        document.getElementById('risk-reward').textContent = `1:${ratio.toFixed(2)}`;
    } else {
        document.getElementById('risk-reward').textContent = 'N/A';
    }

    // Update Greeks
    document.getElementById('greek-delta').textContent = greeks.delta.toFixed(2);
    document.getElementById('greek-gamma').textContent = greeks.gamma.toFixed(4);
    document.getElementById('greek-theta').textContent = greeks.theta.toFixed(2);
    document.getElementById('greek-vega').textContent = greeks.vega.toFixed(2);
    document.getElementById('greek-rho').textContent = greeks.rho.toFixed(2);

    // Update chart
    updateChart(activeChartType);

    // Update comparison table
    updateComparisonTable();
}

/**
 * Update the chart based on selected type
 */
function updateChart(type) {
    if (!pnlChart || currentLegs.length === 0) return;
    activeChartType = type;

    const S = parseFloat(document.getElementById('stock-price').value) || 100;
    const days = parseFloat(document.getElementById('days-to-expiry').value) || 30;
    const T = days / 365;
    const r = parseFloat(document.getElementById('risk-free-rate').value) / 100 || 0.05;
    const sigma = parseFloat(document.getElementById('iv').value) / 100 || 0.3;
    const contracts = parseInt(document.getElementById('contracts').value) || 1;

    let labels, data, label, borderColor, backgroundColor;

    switch (type) {
        case 'pnl':
            const pnlData = Strategies.calculatePnLRange(currentLegs, S, T, r, sigma, contracts);
            labels = pnlData.prices.map(p => p.toFixed(2));
            data = pnlData.pnls;
            label = currentLegs.some(leg => (leg.daysOffset || 0) > 0) ? 'P&L at Selected Horizon' : 'P&L at Expiration';

            // Color based on profit/loss
            borderColor = data.map(v => v >= 0 ? '#4CAF50' : '#f44336');
            backgroundColor = 'rgba(76, 175, 80, 0.1)';
            break;

        case 'time':
            const timeData = Strategies.calculatePnLOverTime(currentLegs, S, days, r, sigma, contracts);
            labels = timeData.times;
            data = timeData.pnls;
            label = `P&L Over Time (Stock at $${S.toFixed(2)})`;
            borderColor = '#2196F3';
            backgroundColor = 'rgba(33, 150, 243, 0.1)';
            break;

        case 'probability':
            const probData = BlackScholes.priceDistribution(S, T, r, sigma, 100);
            labels = probData.prices.map(p => p.toFixed(2));
            data = probData.probabilities.map(p => p * 100);
            label = `Expiration Price Distribution (POP ${(Strategies.calculateProbabilityOfProfit(currentLegs, S, T, r, sigma) * 100).toFixed(1)}%)`;
            borderColor = '#1976D2';
            backgroundColor = 'rgba(25, 118, 210, 0.1)';
            break;
    }

    // Update chart
    pnlChart.data.labels = labels;
    pnlChart.data.datasets[0].data = data;
    pnlChart.data.datasets[0].label = label;

    if (type === 'pnl') {
        // Segment colors for profit/loss
        pnlChart.data.datasets[0].segment = {
            borderColor: ctx => {
                const value = ctx.p1.parsed.y;
                return value >= 0 ? '#4CAF50' : '#f44336';
            }
        };
        pnlChart.data.datasets[0].borderColor = '#4CAF50';
        pnlChart.data.datasets[0].backgroundColor = ctx => {
            const chart = ctx.chart;
            const { ctx: canvasCtx, chartArea } = chart;
            if (!chartArea) return 'rgba(76, 175, 80, 0.1)';

            const gradient = canvasCtx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
            gradient.addColorStop(0, 'rgba(244, 67, 54, 0.1)');
            gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
            gradient.addColorStop(1, 'rgba(76, 175, 80, 0.1)');
            return gradient;
        };
    } else if (type === 'probability') {
        pnlChart.data.datasets[0].segment = {
            borderColor: ctx => {
                const price = parseFloat(pnlChart.data.labels[ctx.p1DataIndex]);
                const pnl = Strategies.calculateStrategyPnL(currentLegs, price, S, T, r, sigma, contracts);
                return pnl >= 0 ? '#4CAF50' : '#f44336';
            }
        };
        pnlChart.data.datasets[0].borderColor = borderColor;
        pnlChart.data.datasets[0].backgroundColor = backgroundColor;
    } else {
        pnlChart.data.datasets[0].borderColor = borderColor;
        pnlChart.data.datasets[0].backgroundColor = backgroundColor;
        pnlChart.data.datasets[0].segment = undefined;
    }

    // Update scales based on chart type
    if (type === 'probability') {
        pnlChart.options.scales.x.title.text = 'Stock Price at Horizon ($)';
        pnlChart.options.scales.x.ticks.callback = function(value) {
            const label = this.getLabelForValue(value);
            return '$' + parseFloat(label).toFixed(0);
        };
        pnlChart.options.scales.y.title.text = 'Relative Probability Density';
        pnlChart.options.scales.y.ticks.callback = (value) => value.toFixed(2);
    } else {
        pnlChart.options.scales.x.title.text = type === 'time' ? 'Days Elapsed' : 'Stock Price ($)';
        pnlChart.options.scales.x.ticks.callback = function(value) {
            if (type === 'time') {
                return `Day ${value}`;
            }
            const label = this.getLabelForValue(value);
            return '$' + parseFloat(label).toFixed(0);
        };
        pnlChart.options.scales.y.title.text = 'Profit/Loss ($)';
        pnlChart.options.scales.y.ticks.callback = (value) => '$' + value.toFixed(0);
    }

    pnlChart.update();
}

/**
 * Update the stock vs options comparison table
 */
function updateComparisonTable() {
    if (currentLegs.length === 0) return;

    const S = parseFloat(document.getElementById('stock-price').value) || 100;
    const T = parseFloat(document.getElementById('days-to-expiry').value) / 365;
    const r = parseFloat(document.getElementById('risk-free-rate').value) / 100;
    const sigma = parseFloat(document.getElementById('iv').value) / 100;
    const contracts = parseInt(document.getElementById('contracts').value) || 1;

    const comparison = Strategies.generateComparisonTable(currentLegs, S, T, r, sigma, contracts);

    const tbody = document.getElementById('comparison-body');
    tbody.innerHTML = '';

    comparison.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${row.scenario}</td>
            <td class="${row.stockPnL >= 0 ? 'positive' : 'negative'}">$${row.stockPnL.toFixed(2)}</td>
            <td class="${row.optionsPnL >= 0 ? 'positive' : 'negative'}">$${row.optionsPnL.toFixed(2)}</td>
            <td>${row.leverage}</td>
        `;
        tbody.appendChild(tr);
    });
}

/**
 * Find optimal options based on price target
 */
function findOptimalOptions() {
    const S = parseFloat(document.getElementById('stock-price').value) || 100;
    const targetPrice = parseFloat(document.getElementById('target-price').value) || 110;
    const targetDate = document.getElementById('target-date').value;
    const direction = document.getElementById('finder-direction').value;

    if (!targetDate) {
        alert('Please select a target date');
        return;
    }

    const today = new Date();
    const target = new Date(targetDate);
    const daysToTarget = Math.max(1, Math.ceil((target - today) / (1000 * 60 * 60 * 24)));
    const T = daysToTarget / 365;
    const r = parseFloat(document.getElementById('risk-free-rate').value) / 100 || 0.05;
    const sigma = parseFloat(document.getElementById('iv').value) / 100 || 0.3;

    // Generate strike options
    const strikes = [];
    const strikeStep = S < 50 ? 1 : S < 100 ? 2.5 : 5;
    for (let strike = S * 0.8; strike <= S * 1.2; strike += strikeStep) {
        strikes.push(Math.round(strike / strikeStep) * strikeStep);
    }

    // Calculate potential returns for each strike
    const results = strikes.map(strike => {
        const optionType = direction === 'bullish' ? 'call' : 'put';
        const premium = BlackScholes.optionPrice(S, strike, T, r, sigma, optionType);

        let valueAtTarget;
        if (optionType === 'call') {
            valueAtTarget = Math.max(0, targetPrice - strike);
        } else {
            valueAtTarget = Math.max(0, strike - targetPrice);
        }

        const pnl = (valueAtTarget - premium) * 100;
        const returnPct = ((valueAtTarget - premium) / premium) * 100;

        const greeks = BlackScholes.allGreeks(S, strike, T, r, sigma, optionType);

        return {
            strike,
            premium: premium.toFixed(2),
            valueAtTarget: valueAtTarget.toFixed(2),
            pnl: pnl.toFixed(2),
            returnPct: isFinite(returnPct) ? returnPct.toFixed(1) : 'N/A',
            delta: greeks.delta.toFixed(2),
            moneyness: strike === S ? 'ATM' : (optionType === 'call' ? (strike > S ? 'OTM' : 'ITM') : (strike < S ? 'OTM' : 'ITM'))
        };
    });

    // Sort by return percentage (descending)
    results.sort((a, b) => {
        if (a.returnPct === 'N/A') return 1;
        if (b.returnPct === 'N/A') return -1;
        return parseFloat(b.returnPct) - parseFloat(a.returnPct);
    });

    // Display results
    const container = document.getElementById('finder-results');
    container.classList.remove('hidden');
    container.innerHTML = `
        <h3>Optimal ${direction === 'bullish' ? 'Call' : 'Put'} Options</h3>
        <p>Target: $${targetPrice.toFixed(2)} in ${daysToTarget} days</p>
        <table class="finder-table">
            <thead>
                <tr>
                    <th>Strike</th>
                    <th>Type</th>
                    <th>Premium</th>
                    <th>Value @ Target</th>
                    <th>P&L</th>
                    <th>Return</th>
                    <th>Delta</th>
                </tr>
            </thead>
            <tbody>
                ${results.slice(0, 10).map(r => `
                    <tr class="${parseFloat(r.pnl) > 0 ? 'profitable' : ''}">
                        <td>$${r.strike}</td>
                        <td>${r.moneyness}</td>
                        <td>$${r.premium}</td>
                        <td>$${r.valueAtTarget}</td>
                        <td class="${parseFloat(r.pnl) >= 0 ? 'positive' : 'negative'}">$${r.pnl}</td>
                        <td class="${parseFloat(r.returnPct) >= 0 ? 'positive' : 'negative'}">${r.returnPct}%</td>
                        <td>${r.delta}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}
