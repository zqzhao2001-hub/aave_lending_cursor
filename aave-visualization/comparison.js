/* ====== Comparison Module ====== */

document.addEventListener('DOMContentLoaded', () => {
  initComparisonTable();
  initRiskRadar();
  initFlowAnimations();
});

/* ====== Comparison Table Data ====== */
function initComparisonTable() {
  const data = [
    {
      dimension: '抵押品要求',
      lending: '<span class="text-aave-danger font-bold">超额抵押</span><br><span class="text-xs">借 $1 需抵押 $1.2-$1.5+</span>',
      flash: '<span class="text-aave-success font-bold">零抵押</span><br><span class="text-xs">原子性保障信用</span>'
    },
    {
      dimension: '时间跨度',
      lending: '<span class="font-bold">无限期</span><br><span class="text-xs">可持续数天/月/年</span>',
      flash: '<span class="font-bold">单笔交易</span><br><span class="text-xs">约 12 秒 (1 个区块)</span>'
    },
    {
      dimension: '利率模型',
      lending: '<span class="text-xs">动态浮动/固定利率<br>由利用率曲线决定<br>年化 2%-80%+</span>',
      flash: '<span class="text-xs">固定手续费<br>0.09% (单次)<br>无年化概念</span>'
    },
    {
      dimension: '失败后果',
      lending: '<span class="text-aave-danger">被清算</span><br><span class="text-xs">损失抵押品 + 清算罚金</span>',
      flash: '<span class="text-aave-warning">交易回滚</span><br><span class="text-xs">资产恢复，仅损失 Gas</span>'
    },
    {
      dimension: '资金规模',
      lending: '<span class="text-xs">受限于抵押品价值<br>LTV 比率决定上限</span>',
      flash: '<span class="text-xs">可借出池中全部流动性<br>理论上可借数亿美元</span>'
    },
    {
      dimension: '主要用途',
      lending: '<span class="text-xs">• 杠杆交易<br>• 做空<br>• 获取流动性<br>• 收益农场</span>',
      flash: '<span class="text-xs">• DEX 套利<br>• 清算执行<br>• 抵押品互换<br>• 自清算</span>'
    },
    {
      dimension: '风险类型',
      lending: '<span class="text-xs">• 清算风险<br>• 利率波动<br>• 预言机风险<br>• 时间敞口</span>',
      flash: '<span class="text-xs">• Gas 浪费<br>• MEV/三明治攻击<br>• 滑点过大<br>• 预言机操纵</span>'
    },
    {
      dimension: '健康因子',
      lending: '<span class="text-xs">核心监控指标<br>HF = (抵押品 × 阈值) / 债务<br>HF < 1 触发清算</span>',
      flash: '<span class="text-xs">不适用<br>由 require 断言替代<br>余额检查即可</span>'
    },
    {
      dimension: '智能合约接口',
      lending: '<span class="text-xs font-mono">supply() → borrow()<br>→ repay() → withdraw()</span>',
      flash: '<span class="text-xs font-mono">flashLoan()<br>→ executeOperation()<br>→ repay (自动)</span>'
    },
    {
      dimension: '原子性',
      lending: '<span class="text-xs">每个操作独立交易<br>存、借、还分开执行</span>',
      flash: '<span class="text-aave-primary font-bold">完全原子</span><br><span class="text-xs">借-用-还在同一交易</span>'
    },
    {
      dimension: '准入门槛',
      lending: '<span class="text-xs">需持有抵押资产<br>适合普通 DeFi 用户</span>',
      flash: '<span class="text-xs">需编写智能合约<br>适合开发者/高级用户</span>'
    },
    {
      dimension: 'V4 特性',
      lending: '<span class="text-xs">• Hub-Spoke 统一流动性<br>• eMode 效率模式<br>• 跨链借贷</span>',
      flash: '<span class="text-xs">• 跨链闪电贷<br>• 更低手续费<br>• 批量闪电贷</span>'
    },
  ];

  const tbody = document.getElementById('comparison-tbody');
  tbody.innerHTML = data.map((row, i) => `
    <tr class="comparison-row" style="animation-delay: ${i * 0.05}s">
      <td class="font-medium text-gray-300">${row.dimension}</td>
      <td>${row.lending}</td>
      <td>${row.flash}</td>
    </tr>
  `).join('');
}

/* ====== Risk Radar Chart ====== */
function initRiskRadar() {
  const ctx = document.getElementById('risk-radar').getContext('2d');

  new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['抵押品风险', '清算风险', 'Gas 损失', 'MEV 攻击', '预言机依赖', '时间敞口'],
      datasets: [
        {
          label: '常规借贷',
          data: [80, 75, 20, 15, 80, 90],
          borderColor: '#2EBAC6',
          backgroundColor: 'rgba(46,186,198,0.15)',
          pointBackgroundColor: '#2EBAC6',
          pointBorderColor: '#2EBAC6',
          pointRadius: 4,
          borderWidth: 2,
        },
        {
          label: '闪电贷',
          data: [5, 0, 85, 95, 50, 10],
          borderColor: '#B6509E',
          backgroundColor: 'rgba(182,80,158,0.15)',
          pointBackgroundColor: '#B6509E',
          pointBorderColor: '#B6509E',
          pointRadius: 4,
          borderWidth: 2,
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#8b949e', font: { size: 12 }, padding: 20 }
        },
        tooltip: {
          backgroundColor: '#1c2333',
          borderColor: '#30363D',
          borderWidth: 1,
          titleColor: '#c9d1d9',
          bodyColor: '#8b949e',
        }
      },
      scales: {
        r: {
          grid: { color: '#21262d' },
          angleLines: { color: '#21262d' },
          pointLabels: { color: '#8b949e', font: { size: 11 } },
          ticks: { display: false },
          suggestedMin: 0,
          suggestedMax: 100,
        }
      }
    }
  });
}

/* ====== Flow Animations ====== */
function initFlowAnimations() {
  const lendingSteps = document.querySelectorAll('#lending-flow .flow-step');
  const flashSteps = document.querySelectorAll('#flashloan-flow .flow-step');

  function animateFlowSteps(steps) {
    let current = 0;
    setInterval(() => {
      steps.forEach(s => s.classList.remove('flow-active'));
      steps[current].classList.add('flow-active');
      current = (current + 1) % steps.length;
    }, 2000);
  }

  animateFlowSteps(lendingSteps);
  setTimeout(() => animateFlowSteps(flashSteps), 500);
}
