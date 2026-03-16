// ==UserScript==
// @name         Etherscan Auto-Fill
// @version      1.0
// @description  Auto-fill API key on Etherscan
// @match        *://etherscan.io/*
// @match        *://www.etherscan.io/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    var API_KEY = 'FE8DQYQ588AG2JNZFFDJXPB2N9BPMWEVY8';

    function fillApiKey() {
        var inputs = document.querySelectorAll('input');
        for (var i = 0; i < inputs.length; i++) {
            var input = inputs[i];
            var name = input.name || '';
            var id = input.id || '';
            var placeholder = input.placeholder || '';
            if ((name.toLowerCase().indexOf('apikey') !== -1 ||
                id.toLowerCase().indexOf('apikey') !== -1 ||
                placeholder.toLowerCase().indexOf('api key') !== -1) && !input.value) {
                input.value = API_KEY;
            }
        }
    }

    setTimeout(fillApiKey, 2000);
})();
