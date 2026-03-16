// ==UserScript==
// @name         Etherscan API Button
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Makes the API button work on Etherscan - adds execute button to any page
// @author       You
// @match        https://etherscan.io/*
// @match        https://sepolia.etherscan.io/*
// @match        https://goerli.etherscan.io/*
// @match        https://etherscan.io/address/*
// @match        https://etherscan.io/tx/*
// @match        https://etherscan.io/token/*
// @match        https://etherscan.io/block/*
// @match        https://etherscan.io/contract/*
// @grant        GM_setValue
// @grant        GM_getValue
// ==/UserScript==

(function() {
    'use strict';

    const API_KEY = 'FE8DQYQ588AG2JNZFFDJXPB2N9BPMWEVY8';

    function init() {
        addApiButton();
        autoFetchContractData();
        setupApiButtonEnhancer();
        
        // Watch for navigation changes (etherscan is SPA-like)
        let lastUrl = location.href;
        new MutationObserver(() => {
            if (location.href !== lastUrl) {
                lastUrl = location.href;
                setTimeout(() => {
                    addApiButton();
                    autoFetchContractData();
                    setupApiButtonEnhancer();
                }, 1500);
            }
        }).observe(document, { subtree: true, childList: true });
    }

async function autoFetchContractData() {
        const path = window.location.pathname;
        
        // Only run on contract/address pages
        if (!path.includes('/address/') && !path.includes('/contract/')) return;
        
        const address = path.split('/address/')[1]?.split('?')[0] || path.split('/contract/')[1]?.split('?')[0];
        if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) return;

        // Check if already fetched
        if (document.getElementById('etherscan-api-data')) return;

        const dataPanel = document.createElement('div');
        dataPanel.id = 'etherscan-api-data';
        dataPanel.style.cssText = `
            position: fixed; left: 20px; top: 100px; z-index: 99998;
            background: #1a1a2e; border: 2px solid #4ade80;
            border-radius: 10px; padding: 15px; max-width: 350px;
            max-height: 70vh; overflow-y: auto;
        `;
        
        dataPanel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <h4 style="color:#4ade80;margin:0;">📡 Contract Data</h4>
                <button onclick="this.closest('#etherscan-api-data').remove()" 
                        style="background:#f87171;border:none;color:#000;padding:3px 8px;border-radius:3px;cursor:pointer;font-size:12px;">✕</button>
            </div>
            <p style="color:#aaa;font-size:12px;">Loading...</p>
        `;
        
        document.body.appendChild(dataPanel);

        try {
            // Fetch ABI
            const abiUrl = new URL('https://api.etherscan.io/v2/api');
            abiUrl.searchParams.set('apikey', API_KEY);
            abiUrl.searchParams.set('chainid', '1');
            abiUrl.searchParams.set('module', 'contract');
            abiUrl.searchParams.set('action', 'getabi');
            abiUrl.searchParams.set('address', address);
            
            const abiRes = await fetch(abiUrl);
            const abiData = await abiRes.json();
            
            if (abiData.status !== '1') {
                dataPanel.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                        <h4 style="color:#4ade80;margin:0;">📡 Contract Data</h4>
                        <button onclick="this.closest('#etherscan-api-data').remove()" 
                                style="background:#f87171;border:none;color:#000;padding:3px 8px;border-radius:3px;cursor:pointer;font-size:12px;">✕</button>
                    </div>
                    <p style="color:#f87171;font-size:12px;">ABI not verified</p>
                `;
                return;
            }
            
            const abi = JSON.parse(abiData.result);
            const functions = abi.filter(f => f.type === 'function');
            const readOnly = functions.filter(f => ['view', 'pure'].includes(f.stateMutability));
            const write = functions.filter(f => !['view', 'pure'].includes(f.stateMutability));

            // Store for autofill
            window._contractABI = abi;
            window._contractAddress = address;
            
            let html = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <h4 style="color:#4ade80;margin:0;">📡 Contract Data</h4>
                    <button onclick="this.closest('#etherscan-api-data').remove()" 
                            style="background:#f87171;border:none;color:#000;padding:3px 8px;border-radius:3px;cursor:pointer;font-size:12px;">✕</button>
                </div>
                <p style="font-size:11px;color:#aaa;word-break:break-all;">${address}</p>
                
                <div style="margin:10px 0;">
                    <strong style="color:#627eea;">📖 ABI Functions</strong>
                    <div style="margin-top:5px;">
                        <span style="color:#4ade80;font-size:11px;">👁 Read: ${readOnly.length}</span><br>
                        <span style="color:#f59e0b;font-size:11px;">✏️ Write: ${write.length}</span>
                    </div>
                </div>
                
                <button id="ap-fill-read" style="width:100%;padding:8px;margin:3px 0;background:#4ade80;border:none;color:#000;border-radius:4px;cursor:pointer;font-size:12px;">
                    🤖 Auto-Fill Read
                </button>
                <button id="ap-fill-write" style="width:100%;padding:8px;margin:3px 0;background:#f59e0b;border:none;color:#000;border-radius:4px;cursor:pointer;font-size:12px;">
                    🤖 Auto-Fill Write
                </button>
                <button onclick="navigator.clipboard.writeText('${address}')" 
                        style="width:100%;padding:8px;margin:3px 0;background:#16213e;border:1px solid #627eea;color:#eee;border-radius:4px;cursor:pointer;font-size:12px;">
                    📋 Copy Address
                </button>
            `;
            
            dataPanel.innerHTML = html;
            
            // Auto-fill Read functions
            document.getElementById('ap-fill-read').onclick = () => autoFillReadFunctions(readOnly);
            
            // Auto-fill Write functions  
            document.getElementById('ap-fill-write').onclick = () => autoFillWriteForms(write);
            
        } catch (e) {
            dataPanel.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <h4 style="color:#4ade80;margin:0;">📡 Contract Data</h4>
                    <button onclick="this.closest('#etherscan-api-data').remove()" 
                            style="background:#f87171;border:none;color:#000;padding:3px 8px;border-radius:3px;cursor:pointer;font-size:12px;">✕</button>
                </div>
                <p style="color:#f87171;font-size:12px;">Error: ${e.message}</p>
            `;
        }
    }

    function autoFillReadFunctions(readOnly) {
        // Find the read contract section - check multiple possible names
        const readSection = document.querySelector('#readContract') || 
                          document.querySelector('#readProxy') ||
                          document.querySelector('[id*="readContract"]') ||
                          document.querySelector('[id*="readProxy"]') ||
                          document.querySelector('.read-contract') ||
                          document.querySelector('.readproxy');
        
        if (!readSection) {
            alert('Read contract section not found. Make sure you are on the Read tab.');
            return;
        }

        // Find all read functions and try to fill them
        readOnly.forEach(fn => {
            const inputs = readSection.querySelectorAll('input');
            inputs.forEach(input => {
                const label = input.closest('tr')?.querySelector('td')?.textContent || '';
                if (label.toLowerCase().includes(fn.name.toLowerCase())) {
                    if (fn.inputs && fn.inputs.length === 0) {
                        const row = input.closest('tr') || input.parentElement;
                        const btn = row?.querySelector('button') || row?.querySelector('a');
                        if (btn) btn.click();
                    }
                }
            });
        });
        
        alert(`Auto-filled ${readOnly.length} read functions. Check the form.`);
    }

    function autoFillWriteForms(write) {
        // Find the write contract section - check multiple possible names
        const writeSection = document.querySelector('#writeContract') || 
                           document.querySelector('#writeProxy') ||
                           document.querySelector('[id*="writeContract"]') ||
                           document.querySelector('[id*="writeProxy"]') ||
                           document.querySelector('.write-contract') ||
                           document.querySelector('.writeproxy');
        
        if (!writeSection) {
            alert('Write contract section not found. Make sure you are on the Write tab.');
            return;
        }

        // Try to find and fill connect wallet button first
        const connectBtn = writeSection.querySelector('button') || writeSection.querySelector('a');
        if (connectBtn && connectBtn.textContent.toLowerCase().includes('connect')) {
            connectBtn.click();
            return;
        }
        
        alert(`Found ${write.length} write functions. Please connect wallet first, then click this button again to fill form fields.`);
    }

    // Find and enhance the API button at the top of contract pages
    function setupApiButtonEnhancer() {
        // Look for any button/link with API text in the contract area
        const selectors = [
            'a:contains("API")',
            'button:contains("API")', 
            '.btn-api',
            '[id*="apiBtn"]',
            'a[href*="docs.etherscan.io"]'
        ];
        
        // Try to find the API button by checking common patterns
        const allLinks = document.querySelectorAll('a, button');
        allLinks.forEach(btn => {
            const text = btn.textContent?.trim().toLowerCase() || '';
            const isApiBtn = text === 'api' || text.includes('api') && btn.closest('.card') || btn.closest('div')?.querySelector('.card-header');
            
            if ((text === 'api' || text.includes('</>')) && !btn.dataset.autopilotEnhanced) {
                btn.dataset.autopilotEnhanced = 'true';
                
                // Style it to be more visible
                btn.style.background = '#627eea';
                btn.style.color = 'white';
                btn.style.fontWeight = 'bold';
                btn.style.padding = '8px 16px';
                btn.style.borderRadius = '4px';
                btn.style.textDecoration = 'none';
                btn.style.display = 'inline-flex';
                btn.style.alignItems = 'center';
                btn.style.gap = '5px';
                
                // Add click handler to show our panel
                btn.addEventListener('click', (e) => {
                    // Execute our API call
                    setTimeout(() => executeApiCall(), 500);
                });
                
                console.log('Etherscan Autopilot: Found and enhanced API button');
            }
        });
        
        // Also create our own floating API button if none found
        if (!document.getElementById('etherscan-floating-api')) {
            const floatingBtn = document.createElement('button');
            floatingBtn.id = 'etherscan-floating-api';
            floatingBtn.innerHTML = '</> API';
            floatingBtn.style.cssText = `
                position: fixed; top: 120px; right: 20px; z-index: 99999;
                background: #627eea; color: white; border: none;
                padding: 10px 16px; border-radius: 6px; cursor: pointer;
                font-size: 13px; font-weight: bold;
                box-shadow: 0 4px 12px rgba(98, 126, 234, 0.4);
            `;
            floatingBtn.addEventListener('click', () => executeApiCall());
            document.body.appendChild(floatingBtn);
        }
    }

    function addApiButton() {
        // Check if button already exists
        if (document.getElementById('etherscan-api-btn')) return;

        // Find a good place to add the button - header or top of page
        const header = document.querySelector('header') || document.querySelector('.navbar') || document.querySelector('.container') || document.body;
        
        const btn = document.createElement('button');
        btn.id = 'etherscan-api-btn';
        btn.innerHTML = '📡 API';
        btn.style.cssText = `
            position: fixed; top: 80px; right: 20px; z-index: 99999;
            background: #627eea; color: white; border: none;
            padding: 12px 20px; border-radius: 8px; cursor: pointer;
            font-size: 14px; font-weight: bold;
            box-shadow: 0 4px 12px rgba(98, 126, 234, 0.4);
        `;
        
        btn.addEventListener('click', executeApiCall);
        document.body.appendChild(btn);

        // Also add to page header if exists
        const pageHeader = document.querySelector('.card-header') || document.querySelector('.page-header');
        if (pageHeader && !pageHeader.querySelector('.api-btn-header')) {
            const headerBtn = btn.cloneNode(true);
            headerBtn.className = 'api-btn-header';
            headerBtn.style.position = 'static';
            headerBtn.style.marginLeft = '10px';
            pageHeader.appendChild(headerBtn);
        }
    }

    async function executeApiCall() {
        const path = window.location.pathname;
        let apiParams = { chainid: '1' };

        if (path.includes('/tx/')) {
            const txHash = path.split('/tx/')[1]?.split('?')[0];
            if (txHash) {
                apiParams = { chainid: '1', module: 'proxy', action: 'eth_getTransactionByHash', txhash: txHash };
            }
        } else if (path.includes('/address/')) {
            const address = path.split('/address/')[1]?.split('?')[0];
            if (address) {
                apiParams = { chainid: '1', module: 'account', action: 'balance', address: address };
            }
        } else if (path.includes('/block/')) {
            const block = path.split('/block/')[1]?.split('?')[0];
            if (block) {
                apiParams = { chainid: '1', module: 'proxy', action: 'eth_getBlockByNumber', tag: block, boolean: 'true' };
            }
        } else if (path.includes('/token/')) {
            const tokenAddress = path.split('/token/')[1]?.split('?')[0];
            if (tokenAddress) {
                apiParams = { chainid: '1', module: 'token', action: 'tokeninfo', contractaddress: tokenAddress };
            }
        } else if (path.includes('/contract/')) {
            const address = path.split('/contract/')[1]?.split('?')[0];
            if (address) {
                apiParams = { chainid: '1', module: 'contract', action: 'getabi', address: address };
            }
        } else {
            apiParams = { chainid: '1', module: 'proxy', action: 'eth_blockNumber' };
        }

        const fullUrl = new URL('https://api.etherscan.io/v2/api');
        fullUrl.searchParams.set('apikey', API_KEY);
        Object.entries(apiParams).forEach(([k, v]) => fullUrl.searchParams.set(k, v));

        try {
            const response = await fetch(fullUrl);
            const data = await response.json();
            showResult(data, fullUrl.toString());
        } catch (error) {
            showResult({ error: error.message }, fullUrl.toString());
        }
    }

    function showResult(data, url) {
        const existing = document.getElementById('etherscan-api-modal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.id = 'etherscan-api-modal';
        modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.8);z-index:99999;display:flex;align-items:center;justify-content:center;';

        const content = document.createElement('div');
        content.style.cssText = 'background:#1a1a2e;color:#eee;padding:30px;border-radius:10px;max-width:800px;max-height:80vh;overflow:auto;font-family:monospace;font-size:14px;';

        content.innerHTML = `
            <h2 style="color:#627eea;margin-top:0;">📡 API Result</h2>
            <p style="color:#aaa;font-size:12px;">URL: <span style="word-break:break-all;">${url}</span></p>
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

    setTimeout(init, 1500);
})();
