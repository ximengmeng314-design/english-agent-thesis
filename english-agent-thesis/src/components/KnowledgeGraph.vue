<template>
  <div class="graph-container">
    <div class="header" style="background: none; box-shadow: none;">
      <button @click="resetView" class="reset-btn">🔄 重置视图</button>
    </div>
    <svg ref="svgRef"></svg>
    <div ref="tooltipRef" class="tooltip"></div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import * as d3 from 'd3';

const emit = defineEmits(['node-click']);

// ================= 配置 =================
const NEO4J_URI = 'http://localhost:7474/db/neo4j/tx/commit';
const NEO4J_AUTH = 'Basic ' + btoa('neo4j:666liuyijia'); 
const LAYER_WIDTH = 250; 

// ================= 状态 =================
const svgRef = ref(null);
const tooltipRef = ref(null);
const loading = ref(true);

const cleanNodes = ref([]); 
const cleanLinks = ref([]);

// 🔥 新增：当前被点中的单词 ID
const selectedNodeId = ref(null);

let d3Nodes = [];
let d3Links = [];

const visibleNodeIds = new Set();
let simulation, svg, g, linkSelection, nodeSelection, zoom;

// ================= 生命周期 =================
onMounted(() => {
  initD3();
  fetchData();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  if (simulation) simulation.stop();
  window.removeEventListener('resize', handleResize);
});

function handleResize() {
  if (!svgRef.value) return;
  const container = svgRef.value.parentElement;
  if (!container) return;
  const { width, height } = container.getBoundingClientRect();
  d3.select(svgRef.value).attr("viewBox", [-width/2, -height/2, width, height]);
  if(simulation) simulation.alpha(0.3).restart();
}

// ================= 1. 获取数据 =================
async function fetchData() {
  loading.value = true;
  const cypher = `MATCH (n) OPTIONAL MATCH (n)-[r]-() RETURN n, r LIMIT 3000`; 
  
  try {
    const res = await fetch(NEO4J_URI, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': NEO4J_AUTH },
      body: JSON.stringify({ statements: [{ statement: cypher, resultDataContents: ["graph"] }] })
    });
    
    const json = await res.json();
    const rawData = json.results[0]?.data || [];
    
    const nodeMap = new Map();
    const linkMap = new Map();

    rawData.forEach(row => {
      const graph = row.graph;

      // 解析节点
      graph.nodes.forEach(n => {
        if (nodeMap.has(n.id)) return; 
        const props = n.properties;
        const labels = n.labels;
        const name = props.label || props.name || props.word || "Unknown";
        
        let type = 'Word';
        let r = 20;
        let level = 2; 

        if (labels.includes('Root')) {
          type = 'Root'; r = 45; level = 0;
        } else if (labels.includes('Theme')) {
          type = 'Theme'; r = 35; level = 1;
        } else {
          type = 'Word'; r = 20; level = 2;
        }

        nodeMap.set(n.id, {
          id: n.id, 
          label: name,
          type: type,
          level: level,
          r: r,
          x: 0, y: 0,
          data: props,
          expanded: type === 'Root' 
        });
      });

      // 解析关系
      graph.relationships.forEach(rel => {
        if (linkMap.has(rel.id)) return;
        const props = rel.properties || {};
        linkMap.set(rel.id, {
          id: rel.id,
          source: rel.startNode,
          target: rel.endNode,
          type: rel.type,
          note: props.note || props.desc || rel.type,
          // 🔥 标记：这是骨架关系(Structure)还是语义关系(Semantic)
          // 只要两头都是 Word，就是语义关系，平时隐藏
          isSemantic: false 
        });
      });
    });

    cleanNodes.value = Array.from(nodeMap.values());
    cleanLinks.value = Array.from(linkMap.values());

    // 预处理：标记哪些连线是“语义连线”，并绑定父子关系
    cleanLinks.value.forEach(link => {
        const sourceNode = nodeMap.get(link.source);
        const targetNode = nodeMap.get(link.target);
        
        if (sourceNode && targetNode) {
            // 判定是否为 Word-Word 连线 (语义网络)
            if (sourceNode.type === 'Word' && targetNode.type === 'Word') {
                link.isSemantic = true; 
            }

            // 绑定父子关系 (用于布局)
            if (sourceNode.type === 'Theme' && targetNode.type === 'Word') targetNode._parentThemeId = sourceNode.id;
            else if (sourceNode.type === 'Word' && targetNode.type === 'Theme') sourceNode._parentThemeId = targetNode.id;
            
            if (sourceNode.type === 'Root' && targetNode.type === 'Theme') targetNode._parentRootId = sourceNode.id;
            else if (sourceNode.type === 'Theme' && targetNode.type === 'Root') sourceNode._parentRootId = targetNode.id;
        }
    });
    
    updateSimulationData();

  } catch (err) {
    console.error("Graph Error:", err);
  } finally {
    loading.value = false;
  }
}

// ================= 2. 🔥🔥 核心：谁显示？谁隐藏？ 🔥🔥 =================
function updateSimulationData() {
  const root = cleanNodes.value.find(n => n.type === 'Root');
  if (!root) {
      d3Nodes = cleanNodes.value; d3Links = cleanLinks.value; render(); return;
  }

  const nextVisibleSet = new Set();
  nextVisibleSet.add(root.id);

  // --- 阶段 A: 常规手风琴逻辑 (Root -> Theme -> Word) ---
  
  // 1. Root 展开 -> 显示 Themes
  if (root.expanded) {
    cleanNodes.value.filter(n => n.type === 'Theme').forEach(t => nextVisibleSet.add(t.id));
  }

  // 2. Theme 展开 -> 显示其子 Words
  cleanNodes.value.filter(n => n.type === 'Word').forEach(w => {
     const parentTheme = cleanNodes.value.find(t => t.id === w._parentThemeId);
     // 只要爸爸展开了，我就显示
     if (parentTheme && parentTheme.expanded && root.expanded) {
        nextVisibleSet.add(w.id);
        // 如果我之前没显示，就飞到爸爸的位置出生
        if (!visibleNodeIds.has(w.id)) { w.x = parentTheme.x; w.y = parentTheme.y; }
     }
  });

  // --- 阶段 B: 🔥 聚光灯逻辑 (召唤关联词) ---
  
  if (selectedNodeId.value) {
      // 找到所有和“当前选中词”有连线的关系
      const relatedLinks = cleanLinks.value.filter(l => 
          l.source === selectedNodeId.value || l.target === selectedNodeId.value
      );

      relatedLinks.forEach(l => {
          // 找到连线的另一头 (邻居)
          const neighborId = (l.source === selectedNodeId.value) ? l.target : l.source;
          const neighborNode = cleanNodes.value.find(n => n.id === neighborId);
          
          // 只有当邻居是 Word 时，才强制召唤它 (Theme 没必要召唤)
          if (neighborNode && neighborNode.type === 'Word') {
              nextVisibleSet.add(neighborId); // 💥 强制显示！不管它爹是谁
              
              // 顺便把它爹 (Theme) 也显示出来，不然它孤零零的怪怪的 (可选)
              // if (neighborNode._parentThemeId) nextVisibleSet.add(neighborNode._parentThemeId);
          }
      });
  }

  visibleNodeIds.clear();
  nextVisibleSet.forEach(id => visibleNodeIds.add(id));

  // 3. 过滤节点
  d3Nodes = cleanNodes.value.filter(n => nextVisibleSet.has(n.id));

  // 4. 🔥 过滤连线 (关键：平时隐藏语义线，选中时只显示相关的)
  d3Links = cleanLinks.value.filter(l => {
    // 基础条件：两头节点必须都可见
    const isVisible = nextVisibleSet.has(l.source) && nextVisibleSet.has(l.target);
    if (!isVisible) return false;

    // 如果是结构线 (Theme-Word)，一直显示
    if (!l.isSemantic) return true;

    // 🔥 如果是语义线 (Word-Word)，只有当它连接了“当前选中词”时才显示
    if (l.isSemantic) {
        return l.source === selectedNodeId.value || l.target === selectedNodeId.value;
    }
    
    return false;
  }).map(l => ({...l})); 

  render();
}

// ================= 3. D3 核心渲染 =================
function initD3() {
  const container = svgRef.value.parentElement;
  const { width, height } = container.getBoundingClientRect();

  svg = d3.select(svgRef.value).attr("viewBox", [-width/2, -height/2, width, height]);

  g = svg.append("g");
  g.attr("transform", `translate(${-width/3}, 0)`);

  zoom = d3.zoom().scaleExtent([0.1, 4]).on("zoom", (e) => g.attr("transform", e.transform));
  svg.call(zoom).on("dblclick.zoom", null);

  simulation = d3.forceSimulation()
    .velocityDecay(0.55) 
    .force("link", d3.forceLink().id(d => d.id).distance(100).strength(0.1)) 
    .force("charge", d3.forceManyBody().strength(-200))      
    .force("collide", d3.forceCollide().radius(35).iterations(2)) 
    // 让 Root 和 Theme 严格排布，Word 稍微自由点
    .force("x", d3.forceX(d => d.level * LAYER_WIDTH).strength(d => d.type === 'Word' ? 0.3 : 1)) 
    .force("y", d3.forceY(0).strength(0.05)); 
    
  linkSelection = g.append("g").attr("class", "links").selectAll("line");
  nodeSelection = g.append("g").attr("class", "nodes").selectAll("g");
}

function render() {
  linkSelection = linkSelection.data(d3Links, d => (d.source.id || d.source) + "-" + (d.target.id || d.target));
  linkSelection.exit().remove();
  
  const linkEnter = linkSelection.enter().append("line")
    .attr("stroke", "#ddd")
    .attr("stroke-width", 2)
    .attr("opacity", 0.6)
    .attr("cursor", "pointer")
    .on("mouseover", handleLinkHover)
    .on("mouseout", handleLinkOut);

  linkSelection = linkEnter.merge(linkSelection);

  // Update Nodes
  nodeSelection = nodeSelection.data(d3Nodes, d => d.id);
  nodeSelection.exit().transition().duration(300).attr("opacity", 0).remove();

  const nodeEnter = nodeSelection.enter().append("g")
    .call(d3.drag().on("start", dragstarted).on("drag", dragged).on("end", dragended))
    .on("click", handleClick)
    .attr("opacity", 0);

  nodeEnter.transition().duration(500).attr("opacity", 1);

  // 节点圆圈
  nodeEnter.append("circle")
    .attr("r", d => d.r)
    .attr("fill", d => {
        if(d.type === 'Root') return '#FF5252'; 
        if(d.type === 'Theme') return '#2196F3'; 
        // 选中状态变色
        if(d.id === selectedNodeId.value) return '#FF9800'; // 橙色
        return '#4CAF50';
    })
    .attr("stroke", "#fff").attr("stroke-width", 2)
    .attr("cursor", "pointer");

  nodeEnter.append("text")
    .text(d => d.label ? d.label.slice(0, 10) : '???')
    .attr("dy", 4)
    .attr("text-anchor", "middle")
    .attr("fill", "white")
    .attr("font-size", "10px")
    .style("pointer-events", "none");

  nodeSelection = nodeEnter.merge(nodeSelection);

  simulation.nodes(d3Nodes).on("tick", ticked);
  simulation.force("link").links(d3Links);
  simulation.alpha(1).restart();
}

function ticked() {
  linkSelection
    .attr("x1", d => d.source.x).attr("y1", d => d.source.y)
    .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
  nodeSelection.attr("transform", d => `translate(${d.x},${d.y})`);
}

// ================= 4. 交互逻辑 =================

function handleClick(event, d) {
  event.stopPropagation();
  
  // 1. 处理折叠/展开 (Theme 和 Root)
  if (d.type === 'Theme') {
      if (!d.expanded) {
          cleanNodes.value.forEach(n => { if (n.type === 'Theme' && n.id !== d.id) n.expanded = false; });
      }
      d.expanded = !d.expanded;
      // 点击 Theme 时，取消单词选中状态，回归清爽模式
      selectedNodeId.value = null; 
      updateSimulationData();
  } 
  else if (d.type === 'Root') {
      d.expanded = !d.expanded;
      updateSimulationData();
  }
  // 2. 🔥 点击单词：激活聚光灯模式
  else if (d.type === 'Word') {
      // 如果点的是同一个，就取消选中（再次点击折叠关系）
      if (selectedNodeId.value === d.id) {
          selectedNodeId.value = null;
      } else {
          selectedNodeId.value = d.id;
      }
      updateSimulationData();
  }
  
  emit('node-click', { ...d.data, id: d.id, label: d.label, type: d.type });
  zoomToNode(d);
}

function handleLinkHover(event, d) {
  d3.select(event.currentTarget).transition().duration(100).attr("stroke", "#FF9800").attr("stroke-width", 5).attr("opacity", 1);
  const sourceLabel = d.source.label || "未知";
  const targetLabel = d.target.label || "未知";
  const displayText = d.note ? `📝 ${d.note}` : `[${d.type}]`; 
  d3.select(tooltipRef.value).html(`
      <div style="font-size:13px; font-weight:bold; color:#FFCA28;">${sourceLabel} → ${targetLabel}</div>
      <div style="margin-top:4px;">${displayText}</div>
    `).style("left", (event.pageX + 15) + "px").style("top", (event.pageY - 28) + "px").style("opacity", 1);
}

function handleLinkOut(event, d) {
  d3.select(event.currentTarget).transition().duration(200).attr("stroke", "#ddd").attr("stroke-width", 2).attr("opacity", 0.6);
  d3.select(tooltipRef.value).style("opacity", 0);
}

function zoomToNode(node) {
  const container = svgRef.value.parentElement;
  if (!container) return;
  const { width } = container.getBoundingClientRect();
  const scale = 1.3;
  const targetXScreen = -width * 0.2; 
  const tx = targetXScreen - node.x * scale;
  const ty = 0 - node.y * scale; 
  const t = d3.zoomIdentity.translate(tx, ty).scale(scale);
  svg.transition().duration(750).ease(d3.easeCubicOut).call(zoom.transform, t);
}

function executeSearch(keyword) {
  if (!keyword) return false;
  const term = keyword.toLowerCase().trim();
  const target = cleanNodes.value.find(n => (n.label && n.label.toLowerCase().includes(term)) || (n.data.meaning && n.data.meaning.includes(term)));
  if (target) {
    if (target.type === 'Word') {
        const parentTheme = cleanNodes.value.find(t => t.id === target._parentThemeId);
        if (parentTheme) {
            cleanNodes.value.forEach(n => { if (n.type === 'Theme' && n.id !== parentTheme.id) n.expanded = false; });
            parentTheme.expanded = true; 
            const root = cleanNodes.value.find(n => n.type === 'Root');
            if (root) root.expanded = true;
        }
        // 搜索时也视为“选中”，显示关系
        selectedNodeId.value = target.id;
    }
    updateSimulationData();
    setTimeout(() => {
        const d3Target = d3Nodes.find(n => n.id === target.id);
        if (d3Target) {
            emit('node-click', { ...d3Target.data, id: d3Target.id, label: d3Target.label });
            zoomToNode(d3Target);
        }
    }, 100);
    return true;
  }
  return false;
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

function resetView() {
    const root = cleanNodes.value.find(n => n.type === 'Root');
    if(root) root.expanded = true;
    cleanNodes.value.filter(n => n.type === 'Theme').forEach(t => t.expanded = false);
    selectedNodeId.value = null; // 重置选中
    updateSimulationData();
    const container = svgRef.value.parentElement;
    if (container) {
      const { width } = container.getBoundingClientRect();
      const t = d3.zoomIdentity.translate(-width/4, 0).scale(1);
      svg.transition().duration(750).call(zoom.transform, t);
    }
}

defineExpose({ executeSearch, resetToRoot: resetView });
</script>

<style scoped>
.graph-container { width: 100%; height: 100%; background: #fafafa; position: relative; overflow: hidden; }
.header { position: absolute; top: 15px; right: 15px; z-index: 10; pointer-events: none; }
.reset-btn { pointer-events: auto; background: #fff; border: 1px solid #ddd; padding: 8px 15px; border-radius: 20px; cursor: pointer; font-size: 13px; color: #555; box-shadow: 0 2px 5px rgba(0,0,0,0.05); transition: 0.2s; }
.reset-btn:hover { color: #2196f3; border-color: #2196f3; background: #f0f7ff; }
svg { width: 100%; height: 100%; display: block; }
.tooltip { position: absolute; background: rgba(30, 30, 30, 0.9); color: #fff; padding: 8px 12px; border-radius: 6px; font-size: 13px; line-height: 1.4; opacity: 0; pointer-events: none; z-index: 999; box-shadow: 0 4px 12px rgba(0,0,0,0.3); white-space: nowrap; transition: opacity 0.2s; }
</style>