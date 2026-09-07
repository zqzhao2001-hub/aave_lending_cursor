/* ====== Flash Loan Module ====== */

document.addEventListener('DOMContentLoaded', () => {
  initDragDrop();
  initCallbackLab();
  initArbitrageSimulator();
  initFlashRiskButtons();
});

/* ====== Drag & Drop Operations ====== */
function initDragDrop() {
  const blocks = document.querySelectorAll('.op-block');
  const dropZone = document.getElementById('execute-drop-zone');
  let selectedOps = [];

  blocks.forEach(block => {
    block.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', block.dataset.op);
      block.style.opacity = '0.5';
    });
    block.addEventListener('dragend', () => {
      block.style.opacity = '1';
    });
    block.addEventListener('click', () => {
      const op = block.dataset.op;
      if (block.classList.contains('selected')) {
        block.classList.remove('selected');
        selectedOps = selectedOps.filter(o => o !== op);
      } else {
        block.classList.add('selected');
        selectedOps.push(op);
      }
      renderDropZone();
    });
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const op = e.dataTransfer.getData('text/plain');
    if (!selectedOps.includes(op)) {
      selectedOps.push(op);
      const block = document.querySelector(`[data-op="${op}"]`);
      if (block) block.classList.add('selected');
    }
    renderDropZone();
  });

  function renderDropZone() {
    const opNames = {
      'swap': '🔄 Swap', 'liquidate': '⚡ Liquidate',
      'collateral-swap': '🔁 Collateral Swap', 'arbitrage': '📈 Arbitrage'
    };
    if (selectedOps.length === 0) {
      dropZone.innerHTML = '<span class="text-gray-600">将操作模块拖入或点击选择</span>';
    } else {
      dropZone.innerHTML = selectedOps.map(op =>
        `<div class="dropped-op">${opNames[op] || op}
          <button class="ml-2 text-gray-500 hover:text-white" onclick="removeOp('${op}')">×</button>
        </div>`
      ).join('');
    }
    document.getElementById('phase-execute-detail').textContent =
      selectedOps.length > 0 ? selectedOps.map(o => opNames[o]).join(' → ') : '选择操作模块';
  }

  window.removeOp = (op) => {
    selectedOps = selectedOps.filter(o => o !== op);
    const block = document.querySelector(`[data-op="${op}"]`);
    if (block) block.classList.remove('selected');
    renderDropZone();
  };

  window.getSelectedOps = () => selectedOps;
}

/* ====== Callback Function Lab ====== */
function initCallbackLab() {
  const btnRun = document.getElementById('btn-run-callback');
  const btnRevert = document.getElementById('btn-revert-callback');

  btnRun.addEventListener('click', () => runCallbackAnimation(true));
  btnRevert.addEventListener('click', () => runCallbackAnimation(false));
}

function runCallbackAnimation(success) {
  const lines = document.querySelectorAll('#callback-code .code-line');
  const result = document.getElementById('callback-result');
  const phases = document.querySelectorAll('.timeline-phase');
  const connectors = document.querySelectorAll('.timeline-connector .connector-flow');

  lines.forEach(l => l.className = l.className.replace(/executing|success-line|failed-line/g, '').trim());
  result.classList.add('hidden');
  phases.forEach(p => p.className = p.className.replace(/active|success|failed|reverted/g, '').trim() + ' timeline-phase');
  connectors.forEach(c => c.className = 'connector-flow');

  const schedule = [
    { line: 0, phase: 0, delay: 0 },
    { line: 6, phase: 0, delay: 400, connector: 0 },
    { line: 7, phase: 0, delay: 800 },
    { line: 8, phase: 1, delay: 1200, connector: 0 },
    { line: 9, phase: 1, delay: 1600 },
    { line: 10, phase: 1, delay: 2000 },
    { line: 11, phase: 1, delay: 2400 },
    { line: 12, phase: 2, delay: 2800, connector: 1 },
    { line: 13, phase: 2, delay: 3200 },
    { line: 14, phase: 2, delay: 3600 },
    { line: 15, phase: 2, delay: 4000 },
  ];

  updateFlashBalance('running', 0, 0);
  document.getElementById('flash-balance-status').textContent = '执行中...';
  document.getElementById('flash-balance-status').className = 'text-xs px-2 py-1 rounded-full bg-yellow-900/30 text-aave-warning';

  schedule.forEach((step, idx) => {
    setTimeout(() => {
      lines.forEach(l => l.classList.remove('executing'));
      lines[step.line].classList.add('executing');
      phases.forEach(p => p.classList.remove('active'));
      phases[step.phase].classList.add('active');

      if (step.connector !== undefined) {
        connectors[step.connector].classList.add('animating');
      }

      if (step.line === 6) {
        updateFlashBalance('borrowed', 100000, 0);
      }
      if (step.line === 8 && success) {
        updateFlashBalance('profit', 100000, 2400);
      }
      if (step.line === 8 && !success) {
        updateFlashBalance('loss', 100000, -500);
      }
    }, step.delay);
  });

  const finalDelay = 4400;
  setTimeout(() => {
    lines.forEach(l => l.classList.remove('executing'));

    if (success) {
      lines[12].classList.add('success-line');
      lines[14].classList.add('success-line');
      phases.forEach(p => p.classList.add('success'));
      result.classList.remove('hidden');
      result.innerHTML = `
        <div class="p-3 bg-aave-success/10 rounded-lg border border-aave-success/30">
          <p class="text-aave-success font-bold">✓ 交易成功! 所有操作已原子完成</p>
          <p class="text-xs text-gray-400 mt-1">借入 $100,000 → 执行策略 → 偿还 $100,090 (含 0.09% 手续费) → 净利润 $2,310</p>
        </div>`;
      document.getElementById('flash-balance-status').textContent = '成功';
      document.getElementById('flash-balance-status').className = 'text-xs px-2 py-1 rounded-full bg-green-900/30 text-aave-success';
      updateFlashBalance('success', 0, 2310);
    } else {
      lines[12].classList.add('failed-line');
      phases.forEach(p => p.classList.add('reverted'));

      connectors.forEach(c => {
        c.classList.remove('animating');
        c.classList.add('reverse');
      });

      showRevertStamp();

      result.classList.remove('hidden');
      result.innerHTML = `
        <div class="p-3 bg-aave-danger/10 rounded-lg border border-aave-danger/30">
          <p class="text-aave-danger font-bold">✕ Transaction Reverted!</p>
          <p class="text-xs text-gray-400 mt-1">require 断言失败: 余额不足以偿还本金+手续费</p>
          <p class="text-xs text-gray-400">所有资产流动已回滚，但 Gas 费 ($${(Math.random() * 100 + 30).toFixed(2)}) 已消耗</p>
        </div>`;
      document.getElementById('flash-balance-status').textContent = '已回滚';
      document.getElementById('flash-balance-status').className = 'text-xs px-2 py-1 rounded-full bg-red-900/30 text-aave-danger';
      updateFlashBalance('reverted', 0, 0);
    }
  }, finalDelay);
}

function updateFlashBalance(state, borrowed, profit) {
  const initialEl = document.getElementById('flash-initial');
  const borrowedEl = document.getElementById('flash-borrowed');
  const profitEl = document.getElementById('flash-profit');

  switch (state) {
    case 'running':
      document.getElementById('flash-initial-val').textContent = '$1,000';
      document.getElementById('flash-borrowed-val').textContent = '$0';
      document.getElementById('flash-profit-val').textContent = '$0';
      borrowedEl.classList.remove('positive', 'negative');
      profitEl.classList.remove('positive', 'negative');
      break;
    case 'borrowed':
      document.getElementById('flash-borrowed-val').textContent = '$' + borrowed.toLocaleString();
      borrowedEl.classList.add('positive');
      break;
    case 'profit':
      document.getElementById('flash-profit-val').textContent = '+$' + profit.toLocaleString();
      profitEl.classList.add('positive');
      break;
    case 'loss':
      document.getElementById('flash-profit-val').textContent = '-$' + Math.abs(profit).toLocaleString();
      profitEl.classList.add('negative');
      break;
    case 'success':
      document.getElementById('flash-borrowed-val').textContent = '$0 (已还)';
      borrowedEl.classList.remove('positive');
      document.getElementById('flash-profit-val').textContent = '+$' + profit.toLocaleString();
      profitEl.classList.add('positive');
      break;
    case 'reverted':
      document.getElementById('flash-borrowed-val').textContent = '$0 (回滚)';
      document.getElementById('flash-profit-val').textContent = '$0 (回滚)';
      borrowedEl.classList.remove('positive', 'negative');
      profitEl.classList.remove('positive', 'negative');
      break;
  }
}

function showRevertStamp() {
  const stamp = document.getElementById('revert-stamp');
  stamp.classList.remove('hidden');
  stamp.classList.add('show');
  setTimeout(() => {
    stamp.classList.remove('show');
    stamp.classList.add('hidden');
  }, 2000);
}

/* ====== Arbitrage Simulator ====== */
function initArbitrageSimulator() {
  const btnSim = document.getElementById('btn-simulate-arb');
  const inputs = ['dex-a-price', 'dex-b-price', 'flash-amount', 'gas-fee'];

  inputs.forEach(id => {
    document.getElementById(id).addEventListener('input', calculateArbitrage);
  });

  btnSim.addEventListener('click', () => {
    const result = calculateArbitrage();
    animateArbitrage(result.profit > 0);
  });

  calculateArbitrage();
}

function calculateArbitrage() {
  const priceA = parseFloat(document.getElementById('dex-a-price').value) || 0;
  const priceB = parseFloat(document.getElementById('dex-b-price').value) || 0;
  const amount = parseFloat(document.getElementById('flash-amount').value) || 0;
  const gas = parseFloat(document.getElementById('gas-fee').value) || 0;

  const lowPrice = Math.min(priceA, priceB);
  const highPrice = Math.max(priceA, priceB);
  const tokensBought = lowPrice > 0 ? amount / lowPrice : 0;
  const sellRevenue = tokensBought * highPrice;
  const spreadProfit = sellRevenue - amount;
  const flashFee = amount * 0.0009;
  const netProfit = spreadProfit - flashFee - gas;

  document.getElementById('arb-spread').textContent = '$' + spreadProfit.toFixed(2);
  document.getElementById('arb-spread').style.color = spreadProfit >= 0 ? '#0ECB81' : '#F6465D';
  document.getElementById('arb-fee').textContent = '-$' + flashFee.toFixed(2);
  document.getElementById('arb-gas').textContent = '-$' + gas.toFixed(2);
  document.getElementById('arb-profit').textContent = (netProfit >= 0 ? '+' : '') + '$' + netProfit.toFixed(2);
  document.getElementById('arb-profit').style.color = netProfit >= 0 ? '#0ECB81' : '#F6465D';

  return { profit: netProfit, spreadProfit, flashFee, gas };
}

function animateArbitrage(success) {
  const visual = document.getElementById('arb-visual');
  const resultEl = document.getElementById('arb-result');
  visual.classList.remove('hidden');

  const nodes = visual.querySelectorAll('.arb-node');
  const arrows = visual.querySelectorAll('.arb-arrow');

  nodes.forEach(n => n.className = 'arb-node');
  arrows.forEach(a => a.className = 'arb-arrow');

  const steps = [
    { node: 0, arrow: null, delay: 0 },
    { node: 0, arrow: 0, delay: 500 },
    { node: 1, arrow: 0, delay: 1000 },
    { node: 1, arrow: 1, delay: 1500 },
    { node: 2, arrow: 1, delay: 2000 },
    { node: 2, arrow: 2, delay: 2500 },
    { node: 3, arrow: 2, delay: 3000 },
  ];

  steps.forEach(step => {
    setTimeout(() => {
      if (step.node !== null) nodes[step.node].classList.add(success ? 'active' : (step.node === 3 ? 'failed' : 'active'));
      if (step.arrow !== null) arrows[step.arrow].classList.add(success ? 'active' : (step.arrow === 2 && !success ? 'failed' : 'active'));
    }, step.delay);
  });

  setTimeout(() => {
    resultEl.classList.remove('hidden');
    if (success) {
      resultEl.innerHTML = `
        <div class="p-3 bg-aave-success/10 rounded-lg border border-aave-success/30 text-center">
          <p class="text-aave-success font-bold">✓ 套利成功!</p>
          <p class="text-xs text-gray-400 mt-1">资金路径: AAVE Vault → 低价 DEX 买入 → 高价 DEX 卖出 → 归还本金+手续费</p>
        </div>`;
    } else {
      resultEl.innerHTML = `
        <div class="p-3 bg-aave-danger/10 rounded-lg border border-aave-danger/30 text-center">
          <p class="text-aave-danger font-bold">✕ 套利失败 - Transaction Reverted</p>
          <p class="text-xs text-gray-400 mt-1">利润不足以覆盖手续费和 Gas，整笔交易自动回滚</p>
        </div>`;
      showRevertStamp();
    }
  }, 3500);
}

/* ====== Flash Loan Risk Buttons ====== */
function initFlashRiskButtons() {
  document.getElementById('btn-gas-risk').addEventListener('click', () => {
    const el = document.getElementById('gas-risk-result');
    el.classList.remove('hidden');
    const gasLost = (Math.random() * 200 + 50).toFixed(2);
    el.innerHTML = `
      <div class="p-3 bg-aave-danger/10 rounded-lg border border-aave-danger/30">
        <p class="text-aave-danger font-bold">⛽ Gas 费损失模拟</p>
        <p class="text-gray-400 text-xs mt-1">交易执行了 95% 后在 require 检查处失败</p>
        <div class="mt-2 space-y-1 text-xs">
          <div class="flex justify-between"><span>消耗 Gas Units</span><span class="text-gray-400">~450,000</span></div>
          <div class="flex justify-between"><span>Gas Price</span><span class="text-gray-400">35 Gwei</span></div>
          <div class="flex justify-between font-bold"><span>实际损失</span><span class="text-aave-danger">$${gasLost}</span></div>
        </div>
        <p class="text-aave-warning text-xs mt-2">⚠️ 业务逻辑回滚 ≠ Gas 回滚。失败的闪电贷仍需支付 Gas。</p>
      </div>`;
  });

  document.getElementById('btn-sandwich').addEventListener('click', () => {
    const el = document.getElementById('sandwich-result');
    el.classList.remove('hidden');
    el.innerHTML = `
      <div class="p-3 bg-aave-warning/10 rounded-lg border border-aave-warning/30">
        <p class="text-aave-warning font-bold">🥪 三明治攻击模拟</p>
        <div class="mt-2 text-xs space-y-2">
          <div class="p-2 bg-aave-dark rounded-lg">
            <p class="text-gray-500">Block #18,234,567 交易排序：</p>
            <p class="text-aave-danger mt-1">1. 🤖 攻击者: 前置买入 ETH (价格推高 0.5%)</p>
            <p class="text-aave-secondary mt-1">2. 👤 你的闪电贷: 在高位买入 ETH</p>
            <p class="text-aave-danger mt-1">3. 🤖 攻击者: 后置卖出 ETH (吃掉你的价差)</p>
          </div>
          <div class="flex justify-between"><span>你的预期利润</span><span class="text-aave-success">+$2,500</span></div>
          <div class="flex justify-between"><span>被 MEV 吃掉</span><span class="text-aave-danger">-$2,800</span></div>
          <div class="flex justify-between font-bold"><span>实际结果</span><span class="text-aave-danger">-$300 (回滚)</span></div>
        </div>
        <p class="text-gray-500 text-xs mt-2">滑点保护建议: 设置 maxSlippage ≤ 0.5%</p>
      </div>`;
  });

  document.getElementById('btn-oracle-attack').addEventListener('click', () => {
    const el = document.getElementById('oracle-attack-result');
    el.classList.remove('hidden');
    el.innerHTML = `
      <div class="p-3 bg-aave-primary/10 rounded-lg border border-aave-primary/30">
        <p class="text-aave-primary font-bold">🎯 预言机操纵攻击路径</p>
        <div class="mt-2 text-xs space-y-1 text-gray-400">
          <p>1. 借入 $50,000,000 闪电贷</p>
          <p>2. 用 $40M 在低流动性 DEX 买入代币 X</p>
          <p>3. 代币 X 价格在该 DEX 被推高 500%</p>
          <p>4. 其他协议读取被操纵的价格</p>
          <p>5. 在其他协议用高估的 X 作抵押借出真实资产</p>
          <p>6. 归还闪电贷，保留借出的资产</p>
        </div>
        <div class="mt-2 p-2 bg-aave-dark rounded-lg text-xs">
          <div class="flex justify-between"><span>攻击成本 (Gas + Fee)</span><span class="text-gray-400">~$50,000</span></div>
          <div class="flex justify-between"><span>攻击收益</span><span class="text-aave-danger">~$8,000,000</span></div>
        </div>
        <p class="text-aave-warning text-xs mt-2">⚠️ 这就是为什么 AAVE 只信任 Chainlink 而非链上 TWAP</p>
      </div>`;
  });
}
