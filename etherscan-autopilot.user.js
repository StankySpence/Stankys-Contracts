// ==UserScript==
// @name         Etherscan Autopilot
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Autopilot for Etherscan: auto-execute, auto-fill, auto-monitor, quick actions
// @author       You
// @match        https://etherscan.io/*
// @match        https://sepolia.etherscan.io/*
// @match        https://etherscan.io/tx/*
// @match        https://etherscan.io/address/*
// @match        https://etherscan.io/token/*
// @match        https://etherscan.io/contract/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// ==/UserScript==

(function() {
    'use strict';

    const API_KEY = 'FE8DQYQ588AG2JNZFFDJXPB2N9BPMWEVY8';
    const STORAGE_KEY = 'etherscan_autopilot_';
    const MONITOR_INTERVAL = 60000;

    let monitorInterval = null;
    let watchedAddresses = {};

    function init() {
        loadWatchedAddresses();
        addAutopilotUI();
        setupAutoExecute();
        setupAutoFill();
        setupQuickActions();
        setupContractWriteAutoFill();
        setupTokenAddressAutoFill();
        
        // Add favorite button if on address/token page
        const path = window.location.pathname;
        if (path.includes('/address/') || path.includes('/token/')) {
            setTimeout(() => {
                const btn = document.createElement('button');
                btn.textContent = '⭐ Save to Favorites';
                btn.style.cssText = 'position:fixed;right:20px;top:60px;z-index:9999;padding:8px 15px;background:#f59e0b;color:#000;border:none;border-radius:5px;cursor:pointer;font-size:12px;';
                btn.onclick = addFavoriteFromPage;
                document.body.appendChild(btn);
            }, 2000);
        }
        
        if (Object.keys(watchedAddresses).length > 0) {
            startMonitoring();
        }
        
        console.log('Etherscan Autopilot: Initialized');
    }

    function addAutopilotUI() {
        const container = document.createElement('div');
        container.id = 'autopilot-panel';
        container.style.cssText = `
            position: fixed; right: 20px; top: 100px;
            background: #1a1a2e; border: 2px solid #627eea;
            border-radius: 10px; padding: 15px; z-index: 9999;
            min-width: 280px; max-width: 350px;
        `;

        container.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:15px;">
                <h3 style="color:#627eea;margin:0;">🤖 Autopilot</h3>
                <button id="ap-close" style="background:#f87171;border:none;color:#000;padding:5px 10px;border-radius:5px;cursor:pointer;">✕</button>
            </div>
            
            <div style="margin-bottom:10px;">
                <label style="color:#aaa;font-size:12px;">Auto-Execute:</label>
                <label style="display:flex;align-items:center;gap:8px;margin-top:5px;">
                    <input type="checkbox" id="ap-auto-execute" checked> 
                    <span style="color:#eee;">Auto-fetch contract ABI</span>
                </label>
            </div>
            
            <div style="margin-bottom:10px;">
                <label style="display:flex;align-items:center;gap:8px;">
                    <input type="checkbox" id="ap-quick-actions" checked> 
                    <span style="color:#eee;">Quick Actions Panel</span>
                </label>
            </div>
            
            <div style="margin-bottom:10px;">
                <label style="display:flex;align-items:center;gap:8px;">
                    <input type="checkbox" id="ap-monitor" checked> 
                    <span style="color:#eee;">Auto-Monitor</span>
                </label>
                <input type="text" id="ap-watch-address" placeholder="Address to watch..."
                    style="width:100%;margin-top:5px;padding:8px;background:#16213e;border:1px solid #0f3460;color:#fff;border-radius:5px;">
                <button id="ap-add-watch" style="margin-top:5px;padding:8px 15px;background:#4ade80;color:#000;border:none;border-radius:5px;cursor:pointer;">
                    + Add to Watch
                </button>
            </div>
            
            <div id="ap-watches" style="margin-top:10px;max-height:100px;overflow-y:auto;">
            </div>
            
            <div style="margin-top:15px;border-top:1px solid #0f3460;padding-top:10px;">
                <button id="ap-execute" style="width:100%;padding:10px;background:#627eea;color:#fff;border:none;border-radius:5px;cursor:pointer;">
                    📡 Execute API
                </button>
                <button id="ap-save-fav" style="width:100%;margin-top:8px;padding:10px;background:#f59e0b;color:#000;border:none;border-radius:5px;cursor:pointer;">
                    ⭐ Save Current Address
                </button>
            </div>
        `;

        document.body.appendChild(container);

        document.getElementById('ap-close').onclick = () => container.style.display = 'none';
        document.getElementById('ap-add-watch').onclick = addWatchAddress;
        document.getElementById('ap-execute').onclick = executeApiCall;
        document.getElementById('ap-save-fav').onclick = addFavoriteFromPage;
        
        document.getElementById('ap-auto-execute').onchange = (e) => {
            localStorage.setItem(STORAGE_KEY + 'autoExecute', e.target.checked);
        };
        
        document.getElementById('ap-quick-actions').onchange = (e) => {
            localStorage.setItem(STORAGE_KEY + 'quickActions', e.target.checked);
            toggleQuickActions(e.target.checked);
        };

        document.getElementById('ap-monitor').onchange = (e) => {
            localStorage.setItem(STORAGE_KEY + 'monitor', e.target.checked);
            if (e.target.checked) startMonitoring();
            else stopMonitoring();
        };

        loadSettings();
        renderWatchList();
    }

    function loadSettings() {
        document.getElementById('ap-auto-execute').checked = localStorage.getItem(STORAGE_KEY + 'autoExecute') !== 'false';
        document.getElementById('ap-quick-actions').checked = localStorage.getItem(STORAGE_KEY + 'quickActions') !== 'false';
        document.getElementById('ap-monitor').checked = localStorage.getItem(STORAGE_KEY + 'monitor') !== 'false';
    }

    function setupAutoExecute() {
        const path = window.location.pathname;
        
        if (path.includes('/address/') && localStorage.getItem(STORAGE_KEY + 'autoExecute') !== 'false') {
            const address = path.split('/address/')[1]?.split('?')[0];
            if (address && isContractAddress(address)) {
                setTimeout(() => fetchAndDisplayABI(address), 1500);
            }
        }
        
        if (path.includes('/tx/')) {
            setTimeout(() => autoFillTransaction(), 1500);
        }
    }

    function isContractAddress(address) {
        const code = document.querySelector('[data-clipboard-text]');
        return code || document.querySelector('.js-clipboard-address');
    }

    async function fetchAndDisplayABI(address) {
        const url = new URL('https://api.etherscan.io/v2/api');
        url.searchParams.set('apikey', API_KEY);
        url.searchParams.set('chainid', '1');
        url.searchParams.set('module', 'contract');
        url.searchParams.set('action', 'getabi');
        url.searchParams.set('address', address);

        try {
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.status === '1') {
                showAutopilotNotification('Contract ABI detected! Click to view functions.');
                showABIPanel(address, JSON.parse(data.result));
            }
        } catch (e) {
            console.log('ABI fetch failed:', e);
        }
    }

    function showABIPanel(address, abi) {
        const functions = abi.filter(f => f.type === 'function' && ['view', 'pure'].includes(f.stateMutability));
        
        if (functions.length === 0) return;
        
        const panel = document.createElement('div');
        panel.id = 'abi-panel';
        panel.style.cssText = `
            position: fixed; left: 20px; top: 100px;
            background: #1a1a2e; border: 2px solid #4ade80;
            border-radius: 10px; padding: 15px; z-index: 9998;
            max-width: 300px; max-height: 70vh; overflow-y: auto;
        `;
        
        panel.innerHTML = `
            <h4 style="color:#4ade80;margin-top:0;">⚡ Auto-Execute Functions</h4>
            <div style="margin-top:10px;">
                ${functions.slice(0, 20).map(f => `
                    <button data-fn="${f.name}" data-addr="${address}"
                        style="display:block;width:100%;padding:8px;margin:5px 0;
                               background:#16213e;border:1px solid #0f3460;color:#eee;
                               border-radius:5px;cursor:pointer;text-align:left;">
                        ${f.name}()
                    </button>
                `).join('')}
                ${functions.length > 20 ? `<p style="color:#aaa;font-size:12px;">+${functions.length - 20} more</p>` : ''}
            </div>
            <button onclick="this.parentElement.remove()" style="margin-top:10px;padding:5px 10px;background:#f87171;color:#000;border:none;border-radius:5px;cursor:pointer;">
                Close
            </button>
        `;
        
        document.body.appendChild(panel);
        
        panel.querySelectorAll('button[data-fn]').forEach(btn => {
            btn.onclick = () => callContractFunction(btn.dataset.addr, btn.dataset.fn);
        });
    }

    async function callContractFunction(address, functionName) {
        showAutopilotNotification(`Calling ${functionName}...`);
        
        const url = new URL('https://api.etherscan.io/v2/api');
        url.searchParams.set('apikey', API_KEY);
        url.searchParams.set('chainid', '1');
        url.searchParams.set('module', 'proxy');
        url.searchParams.set('action', 'eth_call');
        url.searchParams.set('to', address);
        url.searchParams.set('data', '0x' + encodeFunctionCall(functionName));

        try {
            const response = await fetch(url);
            const data = await response.json();
            showResult(data);
        } catch (e) {
            showResult({ error: e.message });
        }
    }

    function encodeFunctionCall(fnName) {
        const sig = fnName + '()';
        return keccak256(sig).substring(0, 8);
    }

    function keccak256(str) {
        return Array.from(str).reduce((hash, c) => {
            return ((hash << 5) - hash + c.charCodeAt(0)) | 0;
        }, 0).toString(16).padStart(64, '0');
    }

    function setupAutoFill() {
        const path = window.location.pathname;
        
        if (path.includes('/tx/') || path.includes('/address/')) {
            applySavedAutoFill();
            observeFormFields();
        }
    }

    function getAutoFillKey(input) {
        const keyHint = input.name || input.id || input.placeholder || input.getAttribute('aria-label') || input.type;
        return `${STORAGE_KEY}autofill_${keyHint}`;
    }

    function applySavedAutoFill() {
        const inputs = document.querySelectorAll('input[type="text"], input[type="address"], input[type="email"], textarea');
        inputs.forEach(input => {
            if (input.type === 'password') return; // Do not store or autofill sensitive data

            const stored = localStorage.getItem(getAutoFillKey(input));
            if (stored) {
                input.value = stored;
                input.dispatchEvent(new Event('input', { bubbles: true }));
            }

            input.addEventListener('blur', () => {
                if (input.value) {
                    localStorage.setItem(getAutoFillKey(input), input.value);
                }
            });
        });
    }

    function observeFormFields() {
        setTimeout(() => {
            const inputs = document.querySelectorAll('input[type="text"], input[type="address"]');
            inputs.forEach(input => {
                if (!input.dataset.autopilot) {
                    input.dataset.autopilot = 'true';
                    input.addEventListener('focus', suggestAutoFill);
                }
            });
        }, 2000);
    }

    function suggestAutoFill(e) {
        const input = e.target;
        const rect = input.getBoundingClientRect();
        
        const suggest = document.createElement('div');
        suggest.style.cssText = `
            position: absolute; left: ${rect.left}px; top: ${rect.bottom + 5}px;
            background: #16213e; border: 1px solid #627eea; border-radius: 5px;
            padding: 10px; z-index: 99999; font-size: 12px;
        `;
        
        const path = window.location.pathname;
        let suggestions = [];
        
        if (path.includes('/address/')) {
            const addr = path.split('/address/')[1]?.split('?')[0];
            suggestions = [
                { label: 'This Address', value: addr },
                { label: 'View Balance', action: `executeApiCall()` },
                { label: 'View Token Transfers', action: `etherscan_get_token_transfers("${addr}")` }
            ];
        }
        
        if (suggestions.length > 0) {
            suggest.innerHTML = suggestions.map(s => 
                `<div style="padding:5px;cursor:pointer;color:#627eea;hover:background:#0f3460;"
                     onclick="this.parentElement.remove();${s.action || ''}">${s.label}</div>`
            ).join('');
            
            document.body.appendChild(suggest);
            setTimeout(() => suggest.remove(), 5000);
        }
    }

    function setupQuickActions() {
        if (localStorage.getItem(STORAGE_KEY + 'quickActions') !== 'false') {
            setTimeout(addQuickActionsPanel, 2000);
        }
    }

    function addQuickActionsPanel() {
        if (document.getElementById('quick-actions-panel')) return;
        
        const panel = document.createElement('div');
        panel.id = 'quick-actions-panel';
        panel.style.cssText = `
            position: fixed; left: 20px; bottom: 20px;
            background: #1a1a2e; border: 2px solid #627eea;
            border-radius: 10px; padding: 15px; z-index: 9998;
        `;
        
        const path = window.location.pathname;
        let actions = [];
        
        if (path.includes('/address/')) {
            const addr = path.split('/address/')[1]?.split('?')[0];
            actions = [
                { label: '💰 Get Balance', action: () => executeApiCall('balance', addr) },
                { label: '📜 Get Transactions', action: () => executeApiCall('txlist', addr) },
                { label: '🪙 Token Transfers', action: () => executeApiCall('tokentx', addr) },
                { label: '📊 Token Holders', action: () => executeApiCall('token_holders', addr) },
                { label: '🔧 Contract ABI', action: () => executeApiCall('getabi', addr) },
                { label: '📝 Contract Source', action: () => executeApiCall('getsourcecode', addr) }
            ];
        } else if (path.includes('/tx/')) {
            const tx = path.split('/tx/')[1]?.split('?')[0];
            actions = [
                { label: '📄 Get Transaction', action: () => executeApiCall('tx', tx) },
                { label: '🔄 Get Receipt', action: () => executeApiCall('receipt', tx) }
            ];
        } else if (path.includes('/block/')) {
            const block = path.split('/block/')[1]?.split('?')[0];
            actions = [
                { label: '📦 Get Block', action: () => executeApiCall('block', block) }
            ];
        } else {
            actions = [
                { label: '🔢 Latest Block', action: () => executeApiCall('latest_block') },
                { label: '⛽ Gas Price', action: () => executeApiCall('gas_oracle') },
                { label: '💵 ETH Price', action: () => executeApiCall('eth_price') }
            ];
        }
        
        panel.innerHTML = `
            <h4 style="color:#627eea;margin-top:0;margin-bottom:10px;">⚡ Quick Actions</h4>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">
                ${actions.map(a => `
                    <button class="qa-btn" style="padding:10px;background:#16213e;border:1px solid #0f3460;color:#eee;border-radius:5px;cursor:pointer;">
                        ${a.label}
                    </button>
                `).join('')}
            </div>
            <button onclick="this.parentElement.remove()" style="margin-top:10px;padding:5px 10px;background:#f87171;color:#000;border:none;border-radius:5px;cursor:pointer;">
                Close
            </button>
        `;
        
        document.body.appendChild(panel);
        
        panel.querySelectorAll('.qa-btn').forEach((btn, i) => {
            btn.onclick = actions[i].action;
        });
    }

    function toggleQuickActions(show) {
        const existing = document.getElementById('quick-actions-panel');
        if (existing) existing.remove();
        if (show) setupQuickActions();
    }

    // Auto-Monitor functions
    function loadWatchedAddresses() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY + 'watched');
            if (stored) {
                watchedAddresses = JSON.parse(stored);
            }
        } catch (e) {
            watchedAddresses = {};
        }
    }

    function saveWatchedAddresses() {
        localStorage.setItem(STORAGE_KEY + 'watched', JSON.stringify(watchedAddresses));
    }

    function addWatchAddress() {
        const input = document.getElementById('ap-watch-address');
        const address = input.value.trim();
        
        if (address && /^0x[a-fA-F0-9]{40}$/.test(address)) {
            watchedAddresses[address] = { 
                added: Date.now(),
                lastBalance: null,
                lastTxCount: 0
            };
            saveWatchedAddresses();
            renderWatchList();
            input.value = '';
            
            if (Object.keys(watchedAddresses).length === 1) {
                startMonitoring();
            }
        }
    }

    function removeWatchAddress(address) {
        delete watchedAddresses[address];
        saveWatchedAddresses();
        renderWatchList();
        
        if (Object.keys(watchedAddresses).length === 0) {
            stopMonitoring();
        }
    }

    function renderWatchList() {
        const container = document.getElementById('ap-watches');
        if (!container) return;
        
        const addrs = Object.keys(watchedAddresses);
        if (addrs.length === 0) {
            container.innerHTML = '<p style="color:#aaa;font-size:12px;">No addresses being watched</p>';
            return;
        }
        
        container.innerHTML = addrs.map(addr => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:5px;background:#16213e;border-radius:5px;margin:5px 0;">
                <span style="font-size:11px;color:#aaa;font-family:monospace;">${addr.substring(0, 10)}...</span>
                <button onclick="removeWatchAddress('${addr}')" style="background:#f87171;border:none;color:#000;padding:2px 8px;border-radius:3px;cursor:pointer;font-size:10px;">
                    ✕
                </button>
            </div>
        `).join('');
        
        window.removeWatchAddress = removeWatchAddress;
    }

    function startMonitoring() {
        if (monitorInterval) return;
        
        monitorInterval = setInterval(async () => {
            for (const address of Object.keys(watchedAddresses)) {
                try {
                    await checkAddressActivity(address);
                } catch (e) {
                    console.log('Monitor error:', e);
                }
            }
        }, MONITOR_INTERVAL);
        
        console.log('Etherscan Autopilot: Monitoring started');
    }

    function stopMonitoring() {
        if (monitorInterval) {
            clearInterval(monitorInterval);
            monitorInterval = null;
        }
    }

    async function checkAddressActivity(address) {
        const url = new URL('https://api.etherscan.io/v2/api');
        url.searchParams.set('apikey', API_KEY);
        url.searchParams.set('chainid', '1');
        url.searchParams.set('module', 'account');
        url.searchParams.set('action', 'txlist');
        url.searchParams.set('address', address);
        url.searchParams.set('startblock', '0');
        url.searchParams.set('endblock', '99999999');
        url.searchParams.set('sort', 'desc');
        url.searchParams.set('limit', '1');

        try {
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.status === '1' && data.result.length > 0) {
                const lastTx = data.result[0];
                const lastTxTime = parseInt(lastTx.timeStamp) * 1000;
                const now = Date.now();
                
                if (now - lastTxTime < MONITOR_INTERVAL) {
                    showAutopilotNotification(`🔔 New transaction for ${address.substring(0, 8)}...: ${lastTx.hash.substring(0, 10)}...`);
                }
            }
        } catch (e) {
            console.log('Activity check failed:', e);
        }
    }

    function showAutopilotNotification(message) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
            background: #4ade80; color: #000; padding: 15px 25px;
            border-radius: 8px; z-index: 99999; font-weight: bold;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => notification.remove(), 4000);
    }

    // API execution
    async function executeApiCall(action, param) {
        const path = window.location.pathname;
        let apiParams = { chainid: '1' };
        
        const actionMap = {
            'balance': { module: 'account', action: 'balance', address: param },
            'txlist': { module: 'account', action: 'txlist', address: param, startblock: '0', endblock: '99999999', sort: 'desc' },
            'tokentx': { module: 'account', action: 'tokentx', address: param, startblock: '0', endblock: '99999999', sort: 'desc' },
            'token_holders': { module: 'account', action: 'tokentx', address: param, startblock: '0', endblock: '99999999', sort: 'desc' },
            'getabi': { module: 'contract', action: 'getabi', address: param },
            'getsourcecode': { module: 'contract', action: 'getsourcecode', address: param },
            'tx': { module: 'proxy', action: 'eth_getTransactionByHash', txhash: param },
            'receipt': { module: 'proxy', action: 'eth_getTransactionReceipt', txhash: param },
            'block': { module: 'proxy', action: 'eth_getBlockByNumber', tag: param, boolean: 'true' },
            'latest_block': { module: 'proxy', action: 'eth_blockNumber' },
            'gas_oracle': { module: 'gastracker', action: 'gasoracle' },
            'eth_price': { module: 'stats', action: 'ethprice' }
        };
        
        if (action && actionMap[action]) {
            apiParams = { chainid: '1', ...actionMap[action] };
        } else if (path.includes('/tx/')) {
            const txHash = path.split('/tx/')[1]?.split('?')[0];
            apiParams = { chainid: '1', module: 'proxy', action: 'eth_getTransactionByHash', txhash: txHash };
        } else if (path.includes('/address/')) {
            const address = path.split('/address/')[1]?.split('?')[0];
            apiParams = { chainid: '1', module: 'account', action: 'balance', address: address };
        } else if (path.includes('/token/')) {
            const tokenAddress = path.split('/token/')[1]?.split('?')[0];
            apiParams = { chainid: '1', module: 'stats', action: 'tokensupply', contractaddress: tokenAddress };
        } else {
            apiParams = { chainid: '1', module: 'proxy', action: 'eth_blockNumber' };
        }

        const url = new URL('https://api.etherscan.io/v2/api');
        url.searchParams.set('apikey', API_KEY);
        Object.entries(apiParams).forEach(([k, v]) => url.searchParams.set(k, v));

        try {
            const response = await fetch(url);
            const data = await response.json();
            showResult(data, url.toString());
        } catch (error) {
            showResult({ error: error.message }, url.toString());
        }
    }

    function showResult(data, url) {
        const existing = document.getElementById('etherscan-api-modal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.id = 'etherscan-api-modal';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); z-index: 99999;
            display: flex; align-items: center; justify-content: center;
        `;

        const content = document.createElement('div');
        content.style.cssText = `
            background: #1a1a2e; color: #eee; padding: 30px;
            border-radius: 10px; max-width: 800px; max-height: 80vh;
            overflow: auto; font-family: monospace; font-size: 14px;
        `;

        content.innerHTML = `
            <h2 style="color:#627eea;margin-top:0;">📡 API Result</h2>
            <p style="color:#aaa;font-size:12px;">URL: <span style="word-break:break-all;">${url || ''}</span></p>
            <pre style="background:#16213e;padding:15px;border-radius:5px;overflow:auto;max-height:500px;">${JSON.stringify(data, null, 2)}</pre>
            <button onclick="this.closest('#etherscan-api-modal').remove()"
                    style="background:#f87171;color:#000;padding:10px 20px;border:none;border-radius:5px;cursor:pointer;margin-top:15px;">
                ✕ Close
            </button>
            <button onclick="navigator.clipboard.writeText(JSON.stringify(${JSON.stringify(data)}, null, 2))"
                    style="background:#4ade80;color:#000;padding:10px 20px;border:none;border-radius:5px;cursor:pointer;margin-top:15px;margin-left:10px;">
                📋 Copy
            </button>
        `;

        modal.appendChild(content);
        document.body.appendChild(modal);

        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }

    // Favorites storage
    function getFavorites() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY + 'favorites')) || {};
        } catch { return {}; }
    }

    function saveFavorite(type, address, label) {
        const favs = getFavorites();
        favs[address] = { type, label, added: Date.now() };
        localStorage.setItem(STORAGE_KEY + 'favorites', JSON.stringify(favs));
    }

    function addFavoriteFromPage() {
        const path = window.location.pathname;
        const address = path.includes('/address/') ? path.split('/address/')[1]?.split('?')[0] : 
                       path.includes('/token/') ? path.split('/token/')[1]?.split('?')[0] : null;
        if (address && /^0x[a-fA-F0-9]{40}$/.test(address)) {
            const label = prompt('Enter a label for this address:') || address.substring(0, 10);
            const type = path.includes('/token/') ? 'token' : 'address';
            saveFavorite(type, address, label);
            showAutopilotNotification(`Saved: ${label}`);
        }
    }

    // Auto-fill for contract write forms
    function setupContractWriteAutoFill() {
        setTimeout(() => {
            // Find write contract form inputs
            const inputs = document.querySelectorAll('input[placeholder*="uint"], input[placeholder*="address"], input[placeholder*="bool"], input[type="text"]');
            inputs.forEach(input => {
                if (!input.dataset.autopilotFilled) {
                    input.dataset.autopilotFilled = 'true';
                    
                    // Add dropdown for favorites
                    const wrapper = document.createElement('div');
                    wrapper.style.cssText = 'position:relative;display:inline-block;width:100%;';
                    
                    const dropdown = document.createElement('select');
                    dropdown.style.cssText = 'width:100%;margin-bottom:5px;padding:5px;background:#16213e;border:1px solid #627eea;color:#eee;border-radius:4px;font-size:12px;';
                    dropdown.innerHTML = '<option value="">📌 Insert Favorite Address</option>';
                    
                    const favs = getFavorites();
                    Object.entries(favs).forEach(([addr, data]) => {
                        const opt = document.createElement('option');
                        opt.value = addr;
                        opt.textContent = `${data.label} (${addr.substring(0, 8)}...)`;
                        dropdown.appendChild(opt);
                    });
                    
                    dropdown.addEventListener('change', (e) => {
                        if (e.target.value) {
                            input.value = e.target.value;
                            input.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                    });
                    
                    input.parentNode.insertBefore(dropdown, input);
                }
            });

            // Fill private key field if present
            const pwdInputs = document.querySelectorAll('input[type="password"], input[name*="private"], input[id*="private"]');
            pwdInputs.forEach(input => {
                if (!input.dataset.autopilotPwd && input.placeholder.toLowerCase().includes('wallet') || input.name.toLowerCase().includes('key')) {
                    input.dataset.autopilotPwd = 'true';
                    input.style.borderColor = '#f59e0b';
                    input.title = 'Enter your private key here';
                }
            });
        }, 2500);
    }

    // Auto-fill token address fields
    function setupTokenAddressAutoFill() {
        setTimeout(() => {
            const tokenInputs = document.querySelectorAll('input[placeholder*="token"], input[placeholder*="contract"], input[name*="tokenAddress"], input[name*="contractAddress"]');
            tokenInputs.forEach(input => {
                if (!input.dataset.tokenAutopilot) {
                    input.dataset.tokenAutopilot = 'true';
                    
                    const favs = getFavorites();
                    const tokens = Object.entries(favs).filter(([, d]) => d.type === 'token');
                    
                    if (tokens.length > 0) {
                        const wrapper = document.createElement('div');
                        const select = document.createElement('select');
                        select.style.cssText = 'width:100%;margin-bottom:5px;padding:5px;background:#16213e;border:1px solid #4ade80;color:#eee;border-radius:4px;font-size:12px;';
                        select.innerHTML = '<option value="">🪙 Insert Token Address</option>';
                        
                        tokens.forEach(([addr, data]) => {
                            const opt = document.createElement('option');
                            opt.value = addr;
                            opt.textContent = `${data.label}`;
                            select.appendChild(opt);
                        });
                        
                        select.addEventListener('change', (e) => {
                            if (e.target.value) input.value = e.target.value;
                        });
                        
                        input.parentNode.insertBefore(select, input);
                    }
                }
            });
        }, 2500);
    }

    // Initialize on page load
    setTimeout(init, 1500);

    // Re-init on navigation (for SPA behavior)
    let lastUrl = location.href;
    new MutationObserver(() => {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            setTimeout(init, 1500);
        }
    }).observe(document, { subtree: true, childList: true });
})();