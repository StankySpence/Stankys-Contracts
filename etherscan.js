import fetch from 'node-fetch';

const API_KEY = 'FE8DQYQ588AG2JNZFFDJXPB2N9BPMWEVY8';
const BASE_URL = 'https://api.etherscan.io/v2/api';

async function queryEtherscan(params, method = 'GET', body = null) {
  const url = new URL(BASE_URL);
  url.searchParams.set('apikey', API_KEY);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  
  const options = { method };
  if (body) options.body = JSON.stringify(body);
  
  const response = await fetch(url.toString(), options);
  return response.json();
}

const args = process.argv.slice(2);
const action = args[0];

async function main() {
switch (action) {
  
  // ============ ACCOUNT & BALANCE QUERIES ============
  
  case 'block':
  case 'blocknumber':
    const blockResult = await queryEtherscan({ chainid: '1', module: 'proxy', action: 'eth_blockNumber' });
    console.log('Latest block:', parseInt(blockResult.result, 16));
    break;
    
  case 'balance':
    const address = args[1];
    const balanceResult = await queryEtherscan({ 
      chainid: '1', 
      module: 'account', 
      action: 'balance', 
      address: address 
    });
    console.log('Balance (ETH):', balanceResult.result / 1e18);
    break;

  case 'balancehistory':
    const histAddress = args[1];
    const blockno = args[2] || '0';
    const histResult = await queryEtherscan({
      chainid: '1',
      module: 'account',
      action: 'balancehistory',
      address: histAddress,
      blockno: blockno
    });
    console.log('Historical balance:', histResult.result / 1e18, 'ETH at block', blockno);
    break;
    
  case 'tx':
  case 'transactions':
  case 'txlist':
    const txAddress = args[1];
    const txResult = await queryEtherscan({ 
      chainid: '1', 
      module: 'account', 
      action: 'txlist', 
      address: txAddress,
      startblock: 0,
      endblock: 99999999,
      sort: 'desc'
    });
    console.log(JSON.stringify(txResult.result?.slice(0, 10) || [], null, 2));
    break;

  case 'internal':
  case 'internaltx':
  case 'txlistinternal':
    const intAddress = args[1];
    const intResult = await queryEtherscan({
      chainid: '1',
      module: 'account',
      action: 'txlistinternal',
      address: intAddress,
      startblock: 0,
      endblock: 99999999,
      sort: 'desc'
    });
    console.log(JSON.stringify(intResult.result?.slice(0, 10) || [], null, 2));
    break;

  case 'minedblocks':
    const minedAddress = args[1];
    const minedResult = await queryEtherscan({
      chainid: '1',
      module: 'account',
      action: 'getminedblocks',
      address: minedAddress
    });
    console.log(JSON.stringify(minedResult.result?.slice(0, 10) || [], null, 2));
    break;

  // ============ TOKEN OPERATIONS ============

  case 'tokentx':
    const tokenAddress = args[1];
    const tokenResult = await queryEtherscan({
      chainid: '1',
      module: 'account',
      action: 'tokentx',
      address: tokenAddress,
      startblock: 0,
      endblock: 99999999,
      sort: 'desc'
    });
    console.log(JSON.stringify(tokenResult.result?.slice(0, 10) || [], null, 2));
    break;

  case 'tokensupply':
    const supplyContract = args[1];
    const supplyResult = await queryEtherscan({
      chainid: '1',
      module: 'stats',
      action: 'tokensupply',
      contractaddress: supplyContract
    });
    console.log('Total Supply:', supplyResult.result);
    break;

  case 'tokenbalance':
    const tokenAddr = args[1];
    const holderAddr = args[2];
    const tokenBalResult = await queryEtherscan({
      chainid: '1',
      module: 'account',
      action: 'tokenbalance',
      contractaddress: tokenAddr,
      address: holderAddr
    });
    console.log('Token Balance:', tokenBalResult.result);
    break;

  case 'tokeninfo':
    const infoContract = args[1];
    const infoResult = await queryEtherscan({
      chainid: '1',
      module: 'token',
      action: 'tokeninfo',
      contractaddress: infoContract
    });
    console.log(JSON.stringify(infoResult.result, null, 2));
    break;

  case 'topholders':
    const holdersContract = args[1];
    const holdersResult = await queryEtherscan({
      chainid: '1',
      module: 'token',
      action: 'topholders',
      contractaddress: holdersContract
    });
    console.log(JSON.stringify(holdersResult.result?.slice(0, 10) || [], null, 2));
    break;

  case 'tokennfttx':
    const nftAddress = args[1];
    const nftResult = await queryEtherscan({
      chainid: '1',
      module: 'account',
      action: 'tokennfttx',
      address: nftAddress,
      startblock: 0,
      endblock: 99999999,
      sort: 'desc'
    });
    console.log(JSON.stringify(nftResult.result?.slice(0, 10) || [], null, 2));
    break;

  case 'token1155tx':
    const nft1155Address = args[1];
    const nft1155Result = await queryEtherscan({
      chainid: '1',
      module: 'account',
      action: 'token1155tx',
      address: nft1155Address,
      startblock: 0,
      endblock: 99999999,
      sort: 'desc'
    });
    console.log(JSON.stringify(nft1155Result.result?.slice(0, 10) || [], null, 2));
    break;

  case 'addresstokenbalance':
    const tokenBalAddr = args[1];
    const allTokenBalResult = await queryEtherscan({
      chainid: '1',
      module: 'account',
      action: 'addresstokenbalance',
      address: tokenBalAddr
    });
    console.log(JSON.stringify(allTokenBalResult.result?.slice(0, 20) || [], null, 2));
    break;

  // ============ CONTRACT OPERATIONS ============

  case 'contract':
  case 'abi':
    const contractAddr = args[1];
    const abiResult = await queryEtherscan({
      chainid: '1',
      module: 'contract',
      action: 'getabi',
      address: contractAddr
    });
    console.log('ABI:', abiResult.result);
    break;

  case 'source':
  case 'getsourcecode':
    const sourceAddr = args[1];
    const sourceResult = await queryEtherscan({
      chainid: '1',
      module: 'contract',
      action: 'getsourcecode',
      address: sourceAddr
    });
    console.log(JSON.stringify(sourceResult.result, null, 2));
    break;

  case 'contractcreation':
  case 'getcontractcreation':
    const creationAddr = args[1];
    const creationResult = await queryEtherscan({
      chainid: '1',
      module: 'contract',
      action: 'getcontractcreation',
      contractaddresses: creationAddr
    });
    console.log(JSON.stringify(creationResult.result, null, 2));
    break;

  case 'verify':
  case 'verifysourcecode':
    const verifyContract = args[1];
    const sourceCode = args[2] || '';
    const compilerVersion = args[3] || 'v0.8.19';
    const verifyResult = await queryEtherscan({
      chainid: '1',
      module: 'contract',
      action: 'verifysourcecode',
      contractaddress: verifyContract,
      sourceCode: sourceCode,
      compilerversion: compilerVersion,
      optimizationUsed: '0',
      runs: '200',
      constructorArguments: args[4] || ''
    });
    console.log(JSON.stringify(verifyResult, null, 2));
    break;

  case 'verifyvyper':
    const vyperContract = args[1];
    const vyperResult = await queryEtherscan({
      chainid: '1',
      module: 'contract',
      action: 'verifyvyper',
      contractaddress: vyperContract,
      codeformat: 'vyper-json',
      sourceCode: args[2] || '',
      compilerversion: args[3] || 'v0.3.10'
    });
    console.log(JSON.stringify(vyperResult, null, 2));
    break;

  case 'verifystylus':
    const stylusContract = args[1];
    const stylusResult = await queryEtherscan({
      chainid: '1',
      module: 'contract',
      action: 'verifystylus',
      contractaddress: stylusContract
    });
    console.log(JSON.stringify(stylusResult, null, 2));
    break;

  case 'verifyproxy':
    const proxyContract = args[1];
    const proxyResult = await queryEtherscan({
      chainid: '1',
      module: 'contract',
      action: 'verifyproxycontract',
      contractaddress: proxyContract
    });
    console.log(JSON.stringify(proxyResult, null, 2));
    break;

  case 'checkverify':
  case 'checkverifystatus':
    const guid = args[1];
    const checkResult = await queryEtherscan({
      chainid: '1',
      module: 'contract',
      action: 'checkverifystatus',
      guid: guid
    });
    console.log(JSON.stringify(checkResult, null, 2));
    break;

  // ============ GAS & NETWORK DATA ============

  case 'gas':
  case 'gasprice':
  case 'gasoracle':
    const gasResult = await queryEtherscan({
      chainid: '1',
      module: 'gastracker',
      action: 'gasoracle'
    });
    console.log('Safe Low:', gasResult.result.SafeGasPrice, 'Gwei');
    console.log('Standard:', gasResult.result.ProposeGasPrice, 'Gwei');
    console.log('Fast:', gasResult.result.FastGasPrice, 'Gwei');
    console.log('Base Fee:', gasResult.result.suggestedBaseFee, 'Gwei');
    break;

  case 'gasestimate':
    const estimateTo = args[1] || '';
    const estimateData = args[2] || '0x';
    const estimateResult = await queryEtherscan({
      chainid: '1',
      module: 'proxy',
      action: 'eth_estimategas',
      to: estimateTo,
      data: estimateData
    });
    console.log('Estimated Gas:', parseInt(estimateResult.result, 16));
    break;

  case 'dailygasprice':
    const dailyGasResult = await queryEtherscan({
      chainid: '1',
      module: 'stats',
      action: 'dailyavggasprice'
    });
    console.log('Daily Avg Gas Price:', dailyGasResult.result);
    break;

  case 'ethsupply':
    const ethSupplyResult = await queryEtherscan({
      chainid: '1',
      module: 'stats',
      action: 'ethsupply'
    });
    console.log('ETH Supply:', ethSupplyResult.result);
    break;

  case 'ethprice':
    const priceResult = await queryEtherscan({
      chainid: '1',
      module: 'stats',
      action: 'ethprice'
    });
    console.log('ETH Price:', '$' + priceResult.result.ethusd);
    break;

  case 'nodecount':
    const nodeResult = await queryEtherscan({
      chainid: '1',
      module: 'stats',
      action: 'nodecount'
    });
    console.log('Node Count:', nodeResult.result);
    break;

  // ============ EVENT LOGS & MONITORING ============

  case 'logs':
  case 'getlogs':
    const fromBlock = args[1] || '12878196';
    const toBlock = args[2] || '12879196';
    const logAddress = args[3] || '';
    const topic0 = args[4] || '';
    const logsResult = await queryEtherscan({
      chainid: '1',
      module: 'logs',
      action: 'getLogs',
      fromBlock: fromBlock,
      toBlock: toBlock,
      address: logAddress,
      topic0: topic0
    });
    console.log(JSON.stringify(logsResult.result?.slice(0, 10) || [], null, 2));
    break;

  case 'txstatus':
  case 'gettxreceiptstatus':
    const txHash = args[1];
    const receiptResult = await queryEtherscan({
      chainid: '1',
      module: 'transaction',
      action: 'gettxreceiptstatus',
      txhash: txHash
    });
    console.log('Receipt Status:', receiptResult.result.status);
    break;

  case 'txexec':
  case 'getstatus':
    const execTxHash = args[1];
    const execResult = await queryEtherscan({
      chainid: '1',
      module: 'transaction',
      action: 'getstatus',
      txhash: execTxHash
    });
    console.log('Execution Status:', execResult.result);
    break;

  // ============ PROXY/RPC METHODS ============

  case 'blockinfo':
  case 'eth_getblockbynumber':
    const blockNum = args[1] || 'latest';
    const blockInfoResult = await queryEtherscan({
      chainid: '1',
      module: 'proxy',
      action: 'eth_getBlockByNumber',
      tag: blockNum,
      boolean: 'true'
    });
    console.log(JSON.stringify(blockInfoResult.result, null, 2));
    break;

  case 'eth_gettransactionbyhash':
    const txHashGet = args[1];
    const txGetResult = await queryEtherscan({
      chainid: '1',
      module: 'proxy',
      action: 'eth_getTransactionByHash',
      txhash: txHashGet
    });
    console.log(JSON.stringify(txGetResult.result, null, 2));
    break;

  case 'eth_gettransactionreceipt':
    const receiptTxHash = args[1];
    const receiptGetResult = await queryEtherscan({
      chainid: '1',
      module: 'proxy',
      action: 'eth_getTransactionReceipt',
      txhash: receiptTxHash
    });
    console.log(JSON.stringify(receiptGetResult.result, null, 2));
    break;

  case 'eth_getcode':
    const codeAddr = args[1];
    const codeBlock = args[2] || 'latest';
    const codeResult = await queryEtherscan({
      chainid: '1',
      module: 'proxy',
      action: 'eth_getCode',
      address: codeAddr,
      tag: codeBlock
    });
    console.log('Bytecode:', codeResult.result);
    break;

  case 'eth_getstorageat':
    const storageAddr = args[1];
    const storagePos = args[2] || '0x0';
    const storageBlock = args[3] || 'latest';
    const storageResult = await queryEtherscan({
      chainid: '1',
      module: 'proxy',
      action: 'eth_getStorageAt',
      address: storageAddr,
      position: storagePos,
      tag: storageBlock
    });
    console.log('Storage:', storageResult.result);
    break;

  case 'eth_call':
    const callTo = args[1];
    const callData = args[2] || '0x';
    const callResult = await queryEtherscan({
      chainid: '1',
      module: 'proxy',
      action: 'eth_call',
      to: callTo,
      data: callData
    });
    console.log('Call Result:', callResult.result);
    break;

  case 'eth_sendrawtransaction':
    const signedTx = args[1];
    const sendResult = await queryEtherscan({
      chainid: '1',
      module: 'proxy',
      action: 'eth_sendRawTransaction',
      hex: signedTx
    });
    console.log(JSON.stringify(sendResult.result, null, 2));
    break;

  // ============ L2 BRIDGE OPERATIONS ============

  case 'plasma':
  case 'txnbridge':
    const plasmaAddr = args[1];
    const plasmaResult = await queryEtherscan({
      chainid: '137',
      module: 'account',
      action: 'txnbridge',
      address: plasmaAddr
    });
    console.log(JSON.stringify(plasmaResult.result?.slice(0, 10) || [], null, 2));
    break;

  case 'deposits':
  case 'getdeposittxs':
    const depositAddr = args[1];
    const chainId = args[2] || '10';
    const depositResult = await queryEtherscan({
      chainid: chainId,
      module: 'account',
      action: 'getdeposittxs',
      address: depositAddr
    });
    console.log(JSON.stringify(depositResult.result?.slice(0, 10) || [], null, 2));
    break;

  case 'withdrawals':
  case 'getwithdrawaltxs':
    const withdrawAddr = args[1];
    const withdrawChainId = args[2] || '10';
    const withdrawResult = await queryEtherscan({
      chainid: withdrawChainId,
      module: 'account',
      action: 'getwithdrawaltxs',
      address: withdrawAddr
    });
    console.log(JSON.stringify(withdrawResult.result?.slice(0, 10) || [], null, 2));
    break;

  // ============ MULTI-CHAIN SUPPORT ============

  case 'chain':
    const chainIdParam = args[1] || '1';
    const chainAction = args[2] || 'blocknumber';
    const chainResult = await queryEtherscan({
      chainid: chainIdParam,
      module: 'proxy',
      action: 'eth_blockNumber'
    });
    console.log('Chain', chainIdParam, 'block:', parseInt(chainResult.result, 16));
    break;

  // ============ HELP ============
    
  default:
    console.log('========================================');
    console.log('   ETHERSCAN API CLIENT');
    console.log('========================================');
    console.log('\nAccount & Balance:');
    console.log('  node etherscan.js block                   - Get latest block number');
    console.log('  node etherscan.js balance <address>       - Get ETH balance');
    console.log('  node etherscan.js balancehistory <addr> [block] - Historical balance (PRO)');
    console.log('  node etherscan.js tx <address>            - Get transactions');
    console.log('  node etherscan.js internal <address>      - Get internal transactions');
    console.log('  node etherscan.js minedblocks <address>  - Get blocks mined by address');
    
    console.log('\nToken Operations:');
    console.log('  node etherscan.js tokentx <address>       - Get ERC20 token transfers');
    console.log('  node etherscan.js tokennfttx <address>   - Get NFT transfers');
    console.log('  node etherscan.js tokensupply <contract> - Get token total supply');
    console.log('  node etherscan.js tokenbalance <token> <holder> - Get token balance');
    console.log('  node etherscan.js tokeninfo <contract>   - Get token info (PRO)');
    console.log('  node etherscan.js topholders <contract> - Get top holders (PRO)');
    console.log('  node etherscan.js addresstokenbalance <addr> - Get all token balances');
    
    console.log('\nContract Operations:');
    console.log('  node etherscan.js contract <address>      - Get contract ABI');
    console.log('  node etherscan.js source <address>       - Get contract source code');
    console.log('  node etherscan.js contractcreation <addr> - Get contract creation info');
    console.log('  node etherscan.js verify <addr> [source] [compiler] - Verify contract');
    console.log('  node etherscan.js checkverify <guid>     - Check verification status');
    console.log('  node etherscan.js verifyvyper <addr>    - Verify Vyper contract');
    console.log('  node etherscan.js verifyproxy <addr>    - Verify proxy contract');
    
    console.log('\nGas & Network:');
    console.log('  node etherscan.js gas                     - Get gas prices');
    console.log('  node etherscan.js gasestimate <to> [data] - Estimate gas');
    console.log('  node etherscan.js dailygasprice          - Get daily avg gas price');
    console.log('  node etherscan.js ethprice                - Get ETH price');
    console.log('  node etherscan.js ethsupply               - Get total ETH supply');
    console.log('  node etherscan.js nodecount               - Get node count');
    
    console.log('\nEvent Logs & Transactions:');
    console.log('  node etherscan.js logs [from] [to] [addr] [topic] - Get event logs');
    console.log('  node etherscan.js txstatus <hash>         - Get tx receipt status');
    console.log('  node etherscan.js txexec <hash>          - Get tx execution status');
    
    console.log('\nProxy/RPC Methods:');
    console.log('  node etherscan.js blockinfo [block]       - Get block info');
    console.log('  node etherscan.js eth_gettransactionbyhash <hash> - Get tx details');
    console.log('  node etherscan.js eth_gettransactionreceipt <hash> - Get tx receipt');
    console.log('  node etherscan.js eth_getcode <addr> [block] - Get contract bytecode');
    console.log('  node etherscan.js eth_getstorageat <addr> [pos] [block] - Get storage');
    console.log('  node etherscan.js eth_call <to> [data]   - Execute call');
    console.log('  node etherscan.js eth_sendrawtransaction <signedTx> - Broadcast tx');
    
    console.log('\nL2 Bridge:');
    console.log('  node etherscan.js plasma <address>        - Get Plasma deposits (Polygon)');
    console.log('  node etherscan.js deposits <address> [chain] - Get L2 deposits');
    console.log('  node etherscan.js withdrawals <address> [chain] - Get L2 withdrawals');
    
    console.log('\nMulti-Chain:');
    console.log('  node etherscan.js chain <chainid>         - Query other chains');
    console.log('  (chainid: 1=Ethereum, 137=Polygon, 10=Optimism, 42161=Arbitrum, 8453=Base)');
    
    console.log('\n========================================');
}
}

main().catch(console.error);
