/* ====== AAVE Protocol Visualizer - Main App ====== */

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initLiquidityPool();
  initHealthFactor();
  initRateCurve();
  initLiquidation();
  initRiskSandbox();
  initHubSpoke();
  initFormulaBadges();
});

/* ====== Tab Navigation ====== */
function initTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  const contents = document.querySelectorAll('.tab-content');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => { c.classList.remove('active'); c.classList.add('hidden'); });
      tab.classList.add('active');
      const target = document.getElementById('tab-' + tab.dataset.tab);
      target.classList.remove('hidden');
      target.classList.add('active');
    });
  });
}

/* ====== Liquidity Pool ====== */
function initLiquidityPool() {
  const supplySlider = document.getElementById('supply-slider');
  const borrowSlider = document.getElementById('borrow-slider');
  const emodeToggle = document.getElementById('emode-toggle');

  function update() {
    const supply = parseFloat(supplySlider.value);
    let borrow = parseFloat(borrowSlider.value);
    if (borrow > supply * 0.99) {
      borrow = supply * 0.99;
      borrowSlider.value = borrow;
    }
    borrowSlider.max = Math.floor(supply * 0.99);

    const utilization = supply > 0 ? (borrow / supply) * 100 : 0;
    const optimalU = 80;
    const baseRate = 2;
    const slope1 = 4;
    const slope2 = 75;
    const reserveFactor = 0.1;

    let borrowRate;
    if (utilization <= optimalU) {
      borrowRate = baseRate + (utilization / optimalU) * slope1;
    } else {
      borrowRate = baseRate + slope1 + ((utilization - optimalU) / (100 - optimalU)) * slope2;
    }
    const supplyRate = borrowRate * (utilization / 100) * (1 - reserveFactor);

    document.getElementById('supply-value').textContent = '$' + supply.toLocaleString();
    document.getElementById('borrow-value').textContent = '$' + borrow.toLocaleString();
    document.getElementById('util-rate').textContent = utilization.toFixed(2) + '%';
    document.getElementById('borrow-apy').textContent = borrowRate.toFixed(2) + '%';
    document.getElementById('supply-apy').textContent = supplyRate.toFixed(2) + '%';

    const tank = document.getElementById('tank-water');
    const tankLabel = document.getElementById('tank-util-label');
    tank.style.height = utilization + '%';
    tankLabel.textContent = utilization.toFixed(0) + '%';

    tank.classList.remove('danger', 'warning');
    if (utilization > 90) tank.classList.add('danger');
    else if (utilization > 70) tank.classList.add('warning');
  }

  supplySlider.addEventListener('input', update);
  borrowSlider.addEventListener('input', update);
  emodeToggle.addEventListener('change', () => {
    const label = emodeToggle.parentElement.nextElementSibling;
    if (emodeToggle.checked) {
      label.querySelector('span:last-child').textContent = 'eMode 已开启 — 抵押率提升至 97%';
    } else {
      label.querySelector('span:last-child').textContent = '抵押率可提升至 97%';
    }
  });
  update();
}

/* ====== Health Factor Gauge ====== */
function initHealthFactor() {
  const collateralSlider = document.getElementById('collateral-slider');
  const debtSlider = document.getElementById('debt-slider');
  const volSlider = document.getElementById('volatility-slider');
  const canvas = document.getElementById('hf-gauge');
  const ctx = canvas.getContext('2d');

  function drawGauge(hf) {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h - 10;
    const r = 120;
    const startAngle = Math.PI;
    const endAngle = 2 * Math.PI;

    // Background arc
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.lineWidth = 20;
    ctx.strokeStyle = '#21262d';
    ctx.stroke();

    // Colored arc segments
    const segments = [
      { from: 0, to: 0.25, color: '#F6465D' },
      { from: 0.25, to: 0.5, color: '#F0B90B' },
      { from: 0.5, to: 1.0, color: '#0ECB81' },
    ];
    segments.forEach(seg => {
      ctx.beginPath();
      const a1 = startAngle + seg.from * Math.PI;
      const a2 = startAngle + seg.to * Math.PI;
      ctx.arc(cx, cy, r, a1, a2);
      ctx.lineWidth = 20;
      ctx.strokeStyle = seg.color;
      ctx.lineCap = 'round';
      ctx.stroke();
    });

    // Needle
    const clampedHf = Math.max(0, Math.min(hf, 4));
    const needleAngle = startAngle + (1 - Math.min(clampedHf / 4, 1)) * Math.PI;
    const needleLen = r - 10;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + needleLen * Math.cos(needleAngle), cy + needleLen * Math.sin(needleAngle));
    ctx.strokeStyle = '#c9d1d9';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Center dot
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#c9d1d9';
    ctx.fill();

    // Scale labels
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#8b949e';
    ctx.textAlign = 'center';
    const labels = [
      { val: '0', angle: Math.PI },
      { val: '1', angle: Math.PI * 1.25 },
      { val: '2', angle: Math.PI * 1.5 },
      { val: '3', angle: Math.PI * 1.75 },
      { val: '4', angle: Math.PI * 2 },
    ];
    labels.forEach(l => {
      const lx = cx + (r + 18) * Math.cos(l.angle);
      const ly = cy + (r + 18) * Math.sin(l.angle);
      ctx.fillText(l.val, lx, ly);
    });
  }

  function updateHF() {
    const collateral = parseFloat(collateralSlider.value);
    const debt = parseFloat(debtSlider.value);
    const vol = parseFloat(volSlider.value) / 100;
    const emode = document.getElementById('emode-toggle').checked;
    const threshold = emode ? 0.97 : 0.825;
    const adjustedCollateral = collateral * (1 + vol);
    const hf = debt > 0 ? (adjustedCollateral * threshold) / debt : 99;

    document.getElementById('collateral-value').textContent = '$' + collateral.toLocaleString();
    document.getElementById('debt-value').textContent = '$' + debt.toLocaleString();
    document.getElementById('price-vol').textContent = (vol >= 0 ? '+' : '') + (vol * 100).toFixed(0) + '%';

    const hfNum = document.getElementById('hf-number');
    hfNum.textContent = hf > 10 ? '10+' : hf.toFixed(2);
    hfNum.style.color = hf < 1 ? '#F6465D' : hf < 1.5 ? '#F0B90B' : '#0ECB81';

    drawGauge(hf);
    updateBalance(adjustedCollateral, debt);
    updateLiquidation(hf, adjustedCollateral, debt);
  }

  function updateBalance(collateral, debt) {
    const bar = document.getElementById('balance-bar');
    const maxVal = Math.max(collateral, debt);
    const ratio = maxVal > 0 ? (debt - collateral) / maxVal : 0;
    const angle = Math.max(-15, Math.min(15, ratio * 20));
    bar.style.transform = `rotate(${angle}deg)`;

    const cw = document.getElementById('collateral-weight');
    const dw = document.getElementById('debt-weight');
    const cSize = Math.max(24, Math.min(50, 36 * (collateral / Math.max(collateral, debt, 1))));
    const dSize = Math.max(24, Math.min(50, 36 * (debt / Math.max(collateral, debt, 1))));
    cw.style.width = cSize + 'px';
    cw.style.height = cSize + 'px';
    dw.style.width = dSize + 'px';
    dw.style.height = dSize + 'px';
  }

  collateralSlider.addEventListener('input', updateHF);
  debtSlider.addEventListener('input', updateHF);
  volSlider.addEventListener('input', updateHF);
  document.getElementById('emode-toggle').addEventListener('change', updateHF);
  updateHF();
}

/* ====== Interest Rate Curve ====== */
function initRateCurve() {
  const ctx = document.getElementById('rate-chart').getContext('2d');
  const optimalU = 80;
  const baseRate = 2;
  const slope1 = 4;
  const slope2 = 75;
  const stableBase = 5;
  const stableSlope1 = 2;
  const stableSlope2 = 60;

  function calcVariable(u) {
    return u <= optimalU
      ? baseRate + (u / optimalU) * slope1
      : baseRate + slope1 + ((u - optimalU) / (100 - optimalU)) * slope2;
  }
  function calcStable(u) {
    return u <= optimalU
      ? stableBase + (u / optimalU) * stableSlope1
      : stableBase + stableSlope1 + ((u - optimalU) / (100 - optimalU)) * stableSlope2;
  }

  const labels = Array.from({ length: 101 }, (_, i) => i);
  const variableData = labels.map(calcVariable);
  const stableData = labels.map(calcStable);

  const chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: '浮动利率 (Variable)',
          data: variableData,
          borderColor: '#2EBAC6',
          backgroundColor: 'rgba(46,186,198,0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          borderWidth: 2,
        },
        {
          label: '固定利率 (Stable)',
          data: stableData,
          borderColor: '#B6509E',
          backgroundColor: 'rgba(182,80,158,0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          borderWidth: 2,
          hidden: true,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          labels: { color: '#8b949e', font: { size: 11 } }
        },
        tooltip: {
          backgroundColor: '#1c2333',
          borderColor: '#30363D',
          borderWidth: 1,
          titleColor: '#c9d1d9',
          bodyColor: '#8b949e',
          callbacks: {
            title: (items) => `利用率: ${items[0].label}%`,
            label: (item) => `${item.dataset.label}: ${item.raw.toFixed(2)}%`,
            afterBody: (items) => {
              if (parseInt(items[0].label) === optimalU) {
                return '⚠️ 最优拐点 — 利率急升区';
              }
              return '';
            }
          }
        },
        annotation: undefined
      },
      scales: {
        x: {
          grid: { color: '#21262d' },
          ticks: { color: '#8b949e', callback: v => v % 20 === 0 ? v + '%' : '', font: { size: 11 } },
          title: { display: true, text: '利用率 (%)', color: '#8b949e' }
        },
        y: {
          grid: { color: '#21262d' },
          ticks: { color: '#8b949e', callback: v => v + '%', font: { size: 11 } },
          title: { display: true, text: '利率 (%)', color: '#8b949e' }
        }
      }
    }
  });

  // Optimal point highlight
  const chartArea = chart.chartArea;
  const tooltip = document.getElementById('optimal-tooltip');
  document.getElementById('rate-chart').addEventListener('mousemove', (e) => {
    const rect = e.target.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const total = rect.width;
    const pct = (x / total) * 100;
    if (Math.abs(pct - optimalU) < 3) {
      tooltip.classList.remove('hidden');
    } else {
      tooltip.classList.add('hidden');
    }
  });
  document.getElementById('rate-chart').addEventListener('mouseleave', () => {
    tooltip.classList.add('hidden');
  });

  // Mode buttons
  document.querySelectorAll('[data-rate]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-rate]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.dataset.rate;
      chart.data.datasets[0].hidden = mode === 'stable';
      chart.data.datasets[1].hidden = mode === 'variable';
      chart.update();
    });
  });
}

/* ====== Liquidation ====== */
function initLiquidation() {
  const liquidateBtn = document.getElementById('liquidate-btn');
  liquidateBtn.addEventListener('click', executeLiquidation);
}

function updateLiquidation(hf, collateral, debt) {
  const safePanel = document.getElementById('liquidation-safe');
  const dangerPanel = document.getElementById('liquidation-danger');
  const statusBadge = document.getElementById('liquidation-status');
  const animPanel = document.getElementById('liquidation-animation');

  if (hf < 1) {
    safePanel.classList.add('hidden');
    dangerPanel.classList.remove('hidden');
    statusBadge.className = 'status-badge status-danger';
    statusBadge.textContent = '危险!';

    const liqDebt = debt * 0.5;
    const liqBonus = liqDebt * 0.05;
    const remaining = collateral - liqDebt - liqBonus;

    document.getElementById('liq-debt').textContent = '$' + liqDebt.toLocaleString(undefined, { maximumFractionDigits: 0 });
    document.getElementById('liq-bonus').textContent = '$' + liqBonus.toLocaleString(undefined, { maximumFractionDigits: 0 });
    document.getElementById('liq-remaining').textContent = '$' + remaining.toLocaleString(undefined, { maximumFractionDigits: 0 });
    animPanel.classList.add('hidden');
  } else if (hf < 1.2) {
    safePanel.classList.add('hidden');
    dangerPanel.classList.add('hidden');
    safePanel.classList.remove('hidden');
    statusBadge.className = 'status-badge status-warning';
    statusBadge.textContent = '警告';
    safePanel.innerHTML = `
      <div class="text-center py-6">
        <div class="text-6xl mb-3 opacity-50">⚠️</div>
        <p class="text-aave-warning">健康因子接近清算线 (HF: ${hf.toFixed(2)})</p>
        <p class="text-xs text-gray-600 mt-1">建议增加抵押品或偿还部分债务</p>
      </div>`;
  } else {
    safePanel.classList.remove('hidden');
    dangerPanel.classList.add('hidden');
    statusBadge.className = 'status-badge status-safe';
    statusBadge.textContent = '安全';
    safePanel.innerHTML = `
      <div class="text-center py-6">
        <div class="text-6xl mb-3 opacity-30">🛡️</div>
        <p class="text-gray-500">当前健康因子安全 (HF ≥ 1)</p>
        <p class="text-xs text-gray-600 mt-1">调低抵押品价值或提高债务以触发清算</p>
      </div>`;
  }
}

function executeLiquidation() {
  const animPanel = document.getElementById('liquidation-animation');
  animPanel.classList.remove('hidden');

  const nodes = animPanel.querySelectorAll('.liq-node');
  nodes.forEach((n, i) => {
    n.style.opacity = '0.3';
    setTimeout(() => { n.style.opacity = '1'; }, 500 * (i + 1));
  });
}

/* ====== Risk Sandbox ====== */
function initRiskSandbox() {
  document.getElementById('btn-black-swan').addEventListener('click', () => {
    const result = document.getElementById('oracle-result');
    result.classList.remove('hidden');
    result.innerHTML = `
      <div class="p-3 bg-aave-danger/10 rounded-lg border border-aave-danger/30">
        <p class="text-aave-danger font-bold mb-1">🔮 黑天鹅事件触发!</p>
        <p class="text-gray-400 text-xs">Chainlink 预言机延迟 30 秒，ETH 价格从 $2,000 闪崩至 $1,200</p>
        <p class="text-gray-400 text-xs mt-1">• 原 HF=1.5 的仓位瞬间降至 HF=0.9</p>
        <p class="text-gray-400 text-xs">• 清算者在价格恢复前完成清算，获利 $${(Math.random() * 50000 + 10000).toFixed(0)}</p>
        <p class="text-gray-400 text-xs">• 借款人损失全部清算奖金</p>
        <p class="text-aave-warning text-xs mt-2">⚠️ 即便正常 HF > 1，预言机延迟仍可导致异常清算</p>
      </div>`;
  });

  document.getElementById('btn-bad-debt').addEventListener('click', () => {
    const result = document.getElementById('baddebt-result');
    result.classList.remove('hidden');
    result.innerHTML = `
      <div class="p-3 bg-aave-warning/10 rounded-lg border border-aave-warning/30">
        <p class="text-aave-warning font-bold mb-1">💀 坏账产生!</p>
        <p class="text-gray-400 text-xs">价格下跌速度超过清算速度</p>
        <div class="mt-2 space-y-1">
          <div class="flex justify-between text-xs"><span>协议坏账</span><span class="text-aave-danger">$${(Math.random() * 5000000 + 1000000).toFixed(0)}</span></div>
          <div class="flex justify-between text-xs"><span>安全模块 (AAVE Staking)</span><span>$120,000,000</span></div>
          <div class="flex justify-between text-xs"><span>罚没比例</span><span class="text-aave-danger">30%</span></div>
          <div class="flex justify-between text-xs"><span>质押者损失</span><span class="text-aave-danger">$36,000,000</span></div>
        </div>
        <p class="text-gray-500 text-xs mt-2">安全模块的 stkAAVE 被罚没用于填补坏账缺口</p>
      </div>`;
  });

  document.getElementById('btn-hub-risk').addEventListener('click', () => {
    const result = document.getElementById('hub-result');
    result.classList.remove('hidden');
    result.innerHTML = `
      <div class="p-3 bg-aave-accent/10 rounded-lg border border-aave-accent/30">
        <p class="text-aave-accent font-bold mb-1">🌐 Hub 中心化风险</p>
        <p class="text-gray-400 text-xs">V4 Hub-Spoke 架构分析：</p>
        <div class="mt-2 space-y-1 text-xs text-gray-400">
          <p>• Hub 节点控制所有流动性路由</p>
          <p>• 若 Hub 被攻击，所有 Spoke 链的资金都受影响</p>
          <p>• 跨链网桥延迟可能导致 3-15 分钟的套利窗口</p>
          <p>• Spoke 链的安全性依赖于网桥验证者集合</p>
        </div>
        <p class="text-aave-warning text-xs mt-2">⚠️ 单一 Hub 的安全性决定整个跨链系统的安全上限</p>
      </div>`;
  });
}

/* ====== Hub-Spoke Canvas ====== */
function initHubSpoke() {
  const canvas = document.getElementById('hub-spoke-canvas');
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  const spokes = [
    { name: 'Ethereum', angle: 0, color: '#627EEA' },
    { name: 'Polygon', angle: Math.PI / 3, color: '#8247E5' },
    { name: 'Arbitrum', angle: 2 * Math.PI / 3, color: '#28A0F0' },
    { name: 'Optimism', angle: Math.PI, color: '#FF0420' },
    { name: 'Avalanche', angle: 4 * Math.PI / 3, color: '#E84142' },
    { name: 'Base', angle: 5 * Math.PI / 3, color: '#0052FF' },
  ];

  let animProgress = 0;
  let particles = [];

  function createParticle(spoke) {
    return {
      spoke, progress: 0, speed: 0.01 + Math.random() * 0.02,
      returning: Math.random() > 0.5
    };
  }

  spokes.forEach(s => {
    for (let i = 0; i < 3; i++) {
      const p = createParticle(s);
      p.progress = Math.random();
      particles.push(p);
    }
  });

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const r = 130;

    // Connection lines
    spokes.forEach(s => {
      const sx = cx + r * Math.cos(s.angle);
      const sy = cy + r * Math.sin(s.angle);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.strokeStyle = s.color + '40';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Particles
    particles.forEach(p => {
      const s = p.spoke;
      const sx = cx + r * Math.cos(s.angle);
      const sy = cy + r * Math.sin(s.angle);
      const t = p.returning ? 1 - p.progress : p.progress;
      const px = cx + (sx - cx) * t;
      const py = cy + (sy - cy) * t;

      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = s.color + '30';
      ctx.fill();

      p.progress += p.speed;
      if (p.progress > 1) {
        p.progress = 0;
        p.returning = !p.returning;
      }
    });

    // Hub center
    const hubGlow = 20 + 5 * Math.sin(animProgress * 0.05);
    ctx.beginPath();
    ctx.arc(cx, cy, hubGlow + 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(88,166,255,0.05)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30);
    grad.addColorStop(0, '#58A6FF');
    grad.addColorStop(1, '#1c2333');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#58A6FF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HUB', cx, cy);

    // Spoke nodes
    spokes.forEach(s => {
      const sx = cx + r * Math.cos(s.angle);
      const sy = cy + r * Math.sin(s.angle);
      ctx.beginPath();
      ctx.arc(sx, sy, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#161B22';
      ctx.fill();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '10px sans-serif';
      ctx.fillStyle = s.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.name, sx, sy);
    });

    animProgress++;
    requestAnimationFrame(draw);
  }

  draw();
}

/* ====== Formula Badges (KaTeX) ====== */
function initFormulaBadges() {
  const tooltip = document.getElementById('formula-tooltip');
  const content = document.getElementById('formula-content');

  document.querySelectorAll('.formula-badge').forEach(badge => {
    badge.addEventListener('mouseenter', (e) => {
      const formula = badge.dataset.formula;
      if (typeof katex !== 'undefined') {
        katex.render(formula, content, { throwOnError: false, displayMode: true });
      } else {
        content.textContent = formula;
      }
      tooltip.classList.remove('hidden');
      const rect = badge.getBoundingClientRect();
      tooltip.style.top = (rect.bottom + 8) + 'px';
      tooltip.style.left = Math.max(10, rect.left - 60) + 'px';
    });
    badge.addEventListener('mouseleave', () => {
      tooltip.classList.add('hidden');
    });
  });
}
