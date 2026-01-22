<template>
  <div class="graph-container">
    <div class="header">
      <h3>Unit 14 & Sleep 知识图谱</h3>
      <div class="controls">
        <div v-if="loading" class="status loading">正在连接数据库...</div>
        <div v-else class="status">
          <span>节点: {{ currentNodes.length }}</span>
          <span class="hint">提示: 搜索可直接定位 | 滚轮缩放 | 拖拽平移</span>
          <button @click="resetToRoot" class="btn">重置视图</button>
        </div>
      </div>
      <div class="legend">
        <span class="dot root"></span>Agent
        <span class="dot unit"></span>Unit
        <span class="dot word"></span>Word
        <span class="dot detail"></span>知识点
      </div>
    </div>
    <svg ref="svgRef"></svg>
    <div ref="tooltipRef" class="tooltip"></div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import * as d3 from 'd3';

// 1. 定义事件
const emit = defineEmits(['node-click']);

// ================= 配置区 =================
const NEO4J_URI = 'http://localhost:7474/db/neo4j/tx/commit';
// ✅ 已自动填入你的密码
const NEO4J_AUTH = 'Basic ' + btoa('neo4j:666liuyijia'); 

// ================= 状态变量定义 (先定义，后使用) =================
const svgRef = ref(null);
const tooltipRef = ref(null);
const loading = ref(true);

const allNodesMap = new Map(); 
const allChildrenMap = new Map();
const currentNodes = ref([]);
const currentLinks = ref([]);

let simulation = null;
let svg = null;
let mainGroup = null;
let linkGroup = null;
let nodeGroup = null;
let zoomBehavior = null;

const highlightedNodeId = ref(null);
const LEVEL_SPACING = 180;

const colorMap = {
  Root: "#FF5252", Unit: "#448AFF", Word: "#69F0AE",
  Concept: "#E040FB", Form: "#FFD740", Definition: "#FFAB40",
  Phrase: "#64FFDA", Sentence: "#B2FAB4", Unknown: "#ccc",
  Section: "#4FC3F7", Category: "#B3E5FC"
};

// ================= 生命周期 =================
onMounted(() => {
  fetchGraph();
});

// ================= 核心逻辑函数 =================

async function fetchGraph() {
  const cypher = `MATCH (n)-[r]->(m) RETURN n, r, m LIMIT 1500`;
  try {
    const response = await fetch(NEO4J_URI, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': NEO4J_AUTH },
      body: JSON.stringify({ statements: [{ statement: cypher, resultDataContents: ["graph"] }] })
    });
    
    if (!response.ok) {
      if (response.status === 401) throw new Error("密码错误 (401 Unauthorized)");
      throw new Error(`网络错误: ${response.status}`);
    }

    const json = await response.json();
    if (json.errors?.length) throw new Error(json.errors[0].message);

    processData(json);
    initD3();
    updateView();
    loading.value = false;
  } catch (err) {
    console.error(err);
    alert("加载失败: " + err.message + "\n(请检查后台控制台日志)");
    loading.value = false;
  }
}

function processData(json) {
  const results = json.results[0]?.data || [];
  results.forEach(item => {
    const graph = item.graph;
    graph.nodes.forEach(n => {
      if (!allNodesMap.has(n.id)) {
        const labels = n.labels;
        const props = n.properties;
        let type = 'Unknown';
        let r = 18;
        
        if (labels.includes('Root')) { type = 'Root'; r = 35; }
        else if (labels.includes('Unit')) { type = 'Unit'; r = 30; }
        else if (labels.includes('Word')) { type = 'Word'; r = 26; }
        else if (labels.includes('Section')) { type = 'Section'; r = 22; }
        else if (labels.includes('Category')) { type = 'Category'; r = 20; }
        else { type = 'Detail'; r = 16; }

        allNodesMap.set(n.id, {
          id: n.id,
          label: props.name || props.content || props.title || "Node",
          cn: props.cn || "",
          detail: props.detail || "",
          tip: props.tip || "",
          type: type,
          r: r,
          expanded: labels.includes('Root'),
          depth: 0,
          parentId: null,
          x: 0, y: 0
        });
      }
    });
    graph.relationships.forEach(r => {
      const parentId = r.startNode;
      const childId = r.endNode;
      if (!allChildrenMap.has(parentId)) allChildrenMap.set(parentId, []);
      if (!allChildrenMap.get(parentId).includes(childId)) allChildrenMap.get(parentId).push(childId);
      
      const childNode = allNodesMap.get(childId);
      if (childNode) childNode.parentId = parentId;
    });
  });
}

function calculateVisibleGraph() {
  const visibleIds = new Set();
  const visibleLinks = [];
  const queue = [];

  let rootNode = null;
  for (const node of allNodesMap.values()) {
    if (node.type === 'Root') { rootNode = node; break; }
  }

  if (rootNode) {
    rootNode.depth = 0;
    queue.push(rootNode.id);
    visibleIds.add(rootNode.id);
  } else {
    // 兼容无Root情况
    for (const node of allNodesMap.values()) {
        if (node.type === 'Unit') { 
            node.depth = 0; 
            queue.push(node.id); visibleIds.add(node.id); node.expanded = false; 
        }
    }
  }

  while (queue.length > 0) {
    const pid = queue.shift();
    const parentNode = allNodesMap.get(pid);

    if (parentNode && parentNode.expanded) {
      const children = allChildrenMap.get(pid) || [];
      children.forEach(cid => {
        if (!visibleIds.has(cid)) {
          const childNode = allNodesMap.get(cid);
          childNode.depth = parentNode.depth + 1;
          
          if (childNode.x === 0 && childNode.y === 0) {
             childNode.x = parentNode.x;
             childNode.y = parentNode.y;
          }

          visibleIds.add(cid);
          queue.push(cid);
        }
        visibleLinks.push({ source: pid, target: cid });
      });
    }
  }

  currentNodes.value = Array.from(visibleIds).map(id => allNodesMap.get(id));
  currentLinks.value = visibleLinks.map(l => ({...l}));
}

// ================= D3 渲染逻辑 =================

function initD3() {
  const container = d3.select(svgRef.value).node().parentNode;
  const width = container.clientWidth || 800; // 防错
  const height = container.clientHeight || 600;

  d3.select(svgRef.value).selectAll("*").remove();

  svg = d3.select(svgRef.value)
    .attr("width", "100%").attr("height", "100%")
    .attr("viewBox", [-width/2, -height/2, width, height])
    .style("background", "#fafafa")
    .style("cursor", "move");

  zoomBehavior = d3.zoom()
    .scaleExtent([0.1, 8])
    .on("zoom", (event) => mainGroup.attr("transform", event.transform));

  svg.call(zoomBehavior).on("dblclick.zoom", null);
  mainGroup = svg.append("g");

  mainGroup.append("defs").append("marker")
    .attr("id", "arrow").attr("viewBox", "0 -5 10 10")
    .attr("refX", 28).attr("refY", 0)
    .attr("markerWidth", 5).attr("markerHeight", 5)
    .attr("orient", "auto")
    .append("path").attr("fill", "#bbb").attr("d", "M0,-5L10,0L0,5");

  linkGroup = mainGroup.append("g").attr("class", "links");
  nodeGroup = mainGroup.append("g").attr("class", "nodes");

  simulation = d3.forceSimulation()
    .force("collide", d3.forceCollide().radius(d => d.r + 10).iterations(2))
    .force("charge", d3.forceManyBody().strength(-200))
    .force("link", d3.forceLink().id(d => d.id).distance(100).strength(0.5))
    .force("x", d3.forceX(d => d.depth * LEVEL_SPACING).strength(1)) 
    .force("y", d3.forceY(0).strength(0.05)) 
    .alphaDecay(0.05);

  simulation.on("tick", ticked);
}

// 解决 ReferenceError 的关键：确保 handleNodeClick 在这里之前已经被定义
// 但由于 JS 提升机制，只要 updateView 内部调用，放在下面定义也是可以的
// 为了保险，我们用 function 关键字定义 updateView
function updateView() {
  calculateVisibleGraph();

  linkGroup.selectAll("path")
    .data(currentLinks.value, d => d.source.id + "-" + d.target.id)
    .join(
      enter => enter.append("path")
        .attr("stroke", "#ccc").attr("stroke-width", 1.5)
        .attr("fill", "none")
        .attr("marker-end", "url(#arrow)"),
      update => update,
      exit => exit.remove()
    );

  nodeGroup.selectAll("g")
    .data(currentNodes.value, d => d.id)
    .join(
      enter => {
        const g = enter.append("g").style("cursor", "pointer");
        
        g.append("circle")
          .attr("r", d => d.r)
          .attr("fill", d => colorMap[d.type] || colorMap.Detail || "#eee")
          .attr("stroke", "#fff").attr("stroke-width", 2)
          .on("click", handleNodeClick) // 绑定点击
          .on("mouseover", showTooltip)
          .on("mouseout", hideTooltip);

        g.append("text")
          .text(d => d.label.length > 15 ? d.label.substring(0, 12) + "..." : d.label)
          .attr("dy", 4).attr("dx", d => d.r + 5)
          .attr("font-size", "11px").style("pointer-events", "none")
          .style("text-shadow", "1px 1px 2px white");
          
        g.call(d3.drag().on("start", dragstarted).on("drag", dragged).on("end", dragended));
        return g;
      },
      update => {
        update.select("circle")
          .attr("stroke", d => d.id === highlightedNodeId.value ? "#FF5252" : "#fff")
          .attr("stroke-width", d => d.id === highlightedNodeId.value ? 4 : 2);
        return update;
      },
      exit => exit.transition().duration(200).style("opacity", 0).remove()
    );

  simulation.nodes(currentNodes.value);
  simulation.force("link").links(currentLinks.value);
  simulation.alpha(1).restart();
}

function ticked() {
  linkGroup.selectAll("path").attr("d", d => {
    // 🛡️ 防御代码：防止 D3 计算未完成时报错 Mundefined
    if (d.source.x === undefined || d.target.x === undefined) return "";
    return `M${d.source.x},${d.source.y} L${d.target.x},${d.target.y}`;
  });

  nodeGroup.selectAll("g").attr("transform", d => {
    if (d.x === undefined) return "";
    return `translate(${d.x},${d.y})`;
  });
}

// ================= 交互函数定义 =================

function handleNodeClick(event, d) {
  event.stopPropagation();
  d.expanded = !d.expanded;
  highlightedNodeId.value = null; 
  updateView();
  
  if (d.x && d.y) {
    svg.transition().duration(750).call(zoomBehavior.translateTo, d.x + 100, d.y);
  }

  emit('node-click', {
    label: d.label,
    cn: d.cn,
    type: d.type,
    detail: d.detail,
    tip: d.tip
  });
}

function showTooltip(event, d) {
  const cnText = d.cn ? `<span style="color:#aaa; margin-left:5px">${d.cn}</span>` : "";
  tooltipRef.value.style.opacity = 1;
  tooltipRef.value.innerHTML = `<strong>${d.label}</strong>${cnText}<br/><span style="font-size:10px; color:#ddd">${d.type}</span>`;
  tooltipRef.value.style.left = (event.pageX + 10) + "px";
  tooltipRef.value.style.top = (event.pageY - 20) + "px";
  d3.select(event.currentTarget).select('circle').attr("stroke", "#333");
}

function hideTooltip(event) {
  tooltipRef.value.style.opacity = 0;
  const isHighlighted = d3.select(event.currentTarget).datum().id === highlightedNodeId.value;
  d3.select(event.currentTarget).select('circle').attr("stroke", isHighlighted ? "#FF5252" : "#fff");
}

function dragstarted(event, d) {
  if (!event.active) simulation.alphaTarget(0.3).restart();
  d.fx = d.x; d.fy = d.y;
}
function dragged(event, d) { d.fx = event.x; d.fy = event.y; }
function dragended(event, d) {
  if (!event.active) simulation.alphaTarget(0);
  d.fx = null; d.fy = null;
}

function executeSearch(keyword) {
  if (!keyword) return false;
  const targetName = keyword.toLowerCase();
  let targetNode = null;

  for (const node of allNodesMap.values()) {
    if (node.label.toLowerCase() === targetName || (node.cn && node.cn.includes(keyword))) {
      targetNode = node;
      break;
    }
  }

  if (!targetNode) return false;

  let curr = targetNode;
  let safety = 0;
  while (curr.parentId && safety < 50) {
    const parent = allNodesMap.get(curr.parentId);
    if (parent) {
      parent.expanded = true;
      curr = parent;
    }
    safety++;
  }

  highlightedNodeId.value = targetNode.id;
  updateView();

  setTimeout(() => {
    if (targetNode.x) {
      svg.transition().duration(1000).call(zoomBehavior.translateTo, targetNode.x, targetNode.y);
    }
    emit('node-click', {
      label: targetNode.label,
      cn: targetNode.cn,
      type: targetNode.type,
      detail: targetNode.detail,
      tip: targetNode.tip
    });
  }, 100);

  return true;
}

function resetToRoot() {
  highlightedNodeId.value = null;
  for (const node of allNodesMap.values()) node.expanded = (node.type === 'Root');
  updateView();
  svg.transition().duration(750).call(zoomBehavior.transform, d3.zoomIdentity);
  emit('node-click', null); 
}

// ================= 最后暴露接口 (确保所有变量已初始化) =================
// ✅ 将 defineExpose 移到最后，这是最安全的做法，防止变量未定义
// ✅ 修改 findNodeByName，让它支持中文模糊匹配
defineExpose({ 
  executeSearch,
  findNodeByName: (name) => {
    if (!name) return null;
    const target = name.toLowerCase().trim(); // 用户输入的句子
    
    // 遍历所有节点，看句子是否包含节点的关键词
    for (const node of allNodesMap.values()) {
      // 排除掉非单词节点 (比如排除 Unit, Section 这种干扰项，只搜 Word)
      // 如果你也想搜 Unit，可以把这个 if 去掉
      if (node.type !== 'Word') continue; 

      // 1. 英文匹配: 用户句子包含单词名 (如 "我想学 sleep")
      const labelMatch = target.includes(node.label.toLowerCase());
      
      // 2. 中文匹配: 用户句子包含中文义 (如 "睡觉怎么说")
      // 注意：必须排除掉空字符串，防止误判
      const cnMatch = node.cn && node.cn.length > 0 && target.includes(node.cn);
      
      if (labelMatch || cnMatch) {
        return node; // 只要命中一个关键词，就返回这个节点
      }
    }
    return null;
  },
  getRandomNodes: (count) => {
    const wordNodes = Array.from(allNodesMap.values()).filter(n => n.type === 'Word');
    if (wordNodes.length === 0) return [];
    return wordNodes.sort(() => 0.5 - Math.random()).slice(0, count);
  }
});
</script>

<style scoped>
.graph-container { width: 100%; height: 100%; position: relative; font-family: sans-serif; overflow: hidden; background-color: #fafafa; }
.controls { position: absolute; top: 10px; left: 10px; z-index: 10; background: rgba(255,255,255,0.9); padding: 10px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
.hint { font-size: 12px; color: #666; margin-left: 10px; }
.btn { margin-left: 10px; cursor: pointer; }
.legend { position: absolute; bottom: 10px; left: 10px; background: rgba(255,255,255,0.9); padding: 10px; border-radius: 8px; font-size: 12px; }
.legend .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-left: 8px; margin-right: 4px; }
.dot.root { background: #FF5252; } .dot.unit { background: #448AFF; } .dot.word { background: #69F0AE; }
.dot.detail { background: #eee; border:1px solid #ccc; }
.tooltip { position: absolute; background: rgba(0,0,0,0.8); color: white; padding: 6px 10px; border-radius: 4px; font-size: 12px; pointer-events: none; opacity: 0; transition: opacity 0.1s; z-index: 100;}
</style>