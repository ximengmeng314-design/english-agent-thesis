<template>
  <div class="relation-graph-container">
    <div v-if="loading" class="loading-tip">正在加载关系网...</div>
    <div v-else-if="nodes.length <= 1 && !loading && centerWord" class="empty-tip">
      😐 "{{ centerWord }}" 暂时没有关联词
    </div>
    <svg ref="svgRef"></svg>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue';
import * as d3 from 'd3';

const props = defineProps(['centerWord']); 
const emit = defineEmits(['node-click']);

// ================= 配置 =================
const NEO4J_URI = 'http://localhost:7474/db/neo4j/tx/commit';
// ⚠️ 密码已修正为你之前的设置
const NEO4J_AUTH = 'Basic ' + btoa('neo4j:666liuyijia'); 

const svgRef = ref(null);
const nodes = ref([]);
const links = ref([]);
const loading = ref(false);
let simulation = null;

// ================= 监听与生命周期 =================
watch(() => props.centerWord, (newWord) => {
  console.log(`[RelationGraph] centerWord changed to: ${newWord}`); // Debug Point 1
  if (newWord) fetchRelationData(newWord);
});

onMounted(() => {
  console.log(`[RelationGraph] Component Mounted. Initial centerWord: ${props.centerWord}`); // Debug Point 2
  if (props.centerWord) fetchRelationData(props.centerWord);
});

// ================= 数据获取 =================
async function fetchRelationData(word) {
  if (!word) return;
  
  loading.value = true;
  console.log(`[RelationGraph] Fetching data for: ${word}`); // Debug Point 3

  // 查中心词(c)，以及和它相连的所有词(n)和关系(r)
  const query = `
    MATCH (c:Word {label: "${word}"})-[r]-(n:Word) 
    RETURN c, r, n LIMIT 20
  `;

  try {
    const res = await fetch(NEO4J_URI, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': NEO4J_AUTH },
      body: JSON.stringify({ statements: [{ statement: query, resultDataContents: ["graph"] }] })
    });
    
    if (!res.ok) {
        throw new Error(`Neo4j request failed: ${res.status} ${res.statusText}`);
    }

    const json = await res.json();
    // Check for errors in the Neo4j response body
    if (json.errors && json.errors.length > 0) {
        console.error("[RelationGraph] Neo4j Query Errors:", json.errors);
        throw new Error(json.errors[0].message);
    }

    const rawData = json.results[0]?.data || [];
    console.log(`[RelationGraph] Raw data received:`, rawData); // Debug Point 4

    // --- 数据清洗 ---
    const nodeMap = new Map();
    const linkList = [];

    // 1. 先把中心点放进去
    nodeMap.set(word, { id: word, label: word, type: 'Center', r: 35 });

    // 2. 遍历数据
    rawData.forEach(row => {
      const graph = row.graph;
      
      // 提取节点
      graph.nodes.forEach(n => {
        const p = n.properties;
        const label = p.label || p.word; // 兼容
        if (!label) return;

        const type = label === word ? 'Center' : 'Neighbor';
        if (!nodeMap.has(label)) {
          nodeMap.set(label, { 
            id: label, 
            label: label, 
            type: type, 
            r: type === 'Center' ? 35 : 22, // 邻居稍微大一点点好点
            data: p 
          });
        }
      });

      // 提取关系 (🔥 优化点：精准获取连线类型和说明)
      // Neo4j 返回的 graph.relationships 是数组，通常只有一条
      // In the raw graph format from Neo4j REST API, relationships are in `graph.relationships`
      // We need to match them to nodes.
      graph.relationships.forEach(rel => {
          // Find source and target labels based on internal IDs if needed, 
          // but here we can try to map them if we have the node map populated.
          // However, the raw data structure is row-based. 
          // A simpler way for visualization is often to just trust the row structure 
          // c (center) - r - n (neighbor).
          
          // Let's refine the logic to ensure we get the right target node for the link.
          // The query returns c, r, n. So `row.graph.nodes` has 2 nodes (usually).
          // One is `word` (center), the other is the neighbor.
          
          const neighborNode = graph.nodes.find(n => {
             const p = n.properties;
             const l = p.label || p.word;
             return l !== word;
          });
          
          if (neighborNode) {
              const p = neighborNode.properties;
              const targetLabel = p.label || p.word;
              
              // Avoid duplicates in links if multiple rows return same relationship
              // A simple check: source is always 'word' (center) for this star graph visual
              const linkExists = linkList.some(l => l.target === targetLabel);
              if (!linkExists) {
                  linkList.push({
                    source: word,
                    target: targetLabel,
                    // 读取数据库里的属性
                    relType: rel.properties.type || 'RELATED', // SYNONYM / ANTONYM
                    note: rel.properties.note || ''            // 中文说明
                  });
              }
          }
      });
    });

    nodes.value = Array.from(nodeMap.values());
    links.value = linkList;
    
    console.log(`[RelationGraph] Processed Nodes:`, nodes.value); // Debug Point 5
    console.log(`[RelationGraph] Processed Links:`, links.value); // Debug Point 6

    // Wait for DOM update then render
    nextTick(() => {
        renderGraph();
    });

  } catch (e) {
    console.error("[RelationGraph] Error in fetchRelationData:", e);
  } finally {
    loading.value = false;
  }
}

// ================= D3 渲染 =================
function renderGraph() {
  if (!svgRef.value) {
      console.warn("[RelationGraph] SVG ref is null, cannot render.");
      return;
  }
  
  const container = svgRef.value.parentElement;
  const width = container.clientWidth || 300;
  const height = container.clientHeight || 300;
  
  console.log(`[RelationGraph] Rendering graph. Size: ${width}x${height}`); // Debug Point 7

  // 清空旧图
  d3.select(svgRef.value).selectAll("*").remove();

  const svg = d3.select(svgRef.value)
    .attr("viewBox", [-width/2, -height/2, width, height]);

  if (simulation) simulation.stop();

  // 力导向配置
  simulation = d3.forceSimulation(nodes.value)
    .force("link", d3.forceLink(links.value).id(d => d.id).distance(100)) // 距离拉长一点，放文字
    .force("charge", d3.forceManyBody().strength(-400)) // 斥力加大
    .force("center", d3.forceCenter(0, 0)); // 强制居中

  // 1. 绘制连线
  const linkGroup = svg.append("g").selectAll("g")
    .data(links.value)
    .join("g");

  const linkLine = linkGroup.append("line")
    .attr("stroke", d => {
      // 🔥 根据关系类型变色
      if (d.relType === 'ANTONYM') return '#ff5252'; // 红
      if (d.relType === 'SYNONYM') return '#4caf50'; // 绿
      return '#999';
    })
    .attr("stroke-width", 2)
    .attr("stroke-dasharray", d => d.relType === 'IS_A' ? "4,4" : "0");

  // 🔥 连线上的文字 (显示 note)
  const linkText = linkGroup.append("text")
    .text(d => d.note)
    .attr("font-size", "10px")
    .attr("fill", "#666")
    .attr("text-anchor", "middle")
    .attr("dy", -4); // 文字稍微往上提一点

  // 2. 绘制节点
  const node = svg.append("g")
    .selectAll("circle")
    .data(nodes.value)
    .join("circle")
    .attr("r", d => d.r)
    .attr("fill", d => d.type === 'Center' ? '#ff9800' : '#2196f3') // 中心橙色，邻居蓝色
    .attr("stroke", "#fff").attr("stroke-width", 2)
    .attr("cursor", "pointer")
    .call(d3.drag() // 加上拖拽更好玩
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended))
    .on("click", (event, d) => {
      event.stopPropagation();
      console.log(`[RelationGraph] Node clicked: ${d.label}`); // Debug Point 8
      emit('node-click', d);
    });

  // 3. 绘制节点文字
  const label = svg.append("g")
    .selectAll("text")
    .data(nodes.value)
    .join("text")
    .text(d => d.label)
    .attr("font-size", 12)
    .attr("text-anchor", "middle")
    .attr("dy", 4)
    .attr("fill", "white")
    .style("pointer-events", "none");

  // 4. 实时更新位置
  simulation.on("tick", () => {
    linkLine
      .attr("x1", d => d.source.x).attr("y1", d => d.source.y)
      .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
    
    // 文字永远在连线中间
    linkText
      .attr("x", d => (d.source.x + d.target.x) / 2)
      .attr("y", d => (d.source.y + d.target.y) / 2);

    node.attr("cx", d => d.x).attr("cy", d => d.y);
    label.attr("x", d => d.x).attr("y", d => d.y);
  });

  // 拖拽辅助函数
  function dragstarted(event, d) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x; d.fy = d.y;
  }
  function dragged(event, d) {
    d.fx = event.x; d.fy = event.y;
  }
  function dragended(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null; d.fy = null;
  }
}
</script>

<style scoped>
.relation-graph-container { 
  width: 100%; 
  height: 100%; /* 这里的 100% 依赖父容器高度 */
  background: #fff; /* 换成白色背景或者浅色，看你喜好 */
  border-radius: 8px; 
  overflow: hidden; 
  position: relative; 
  border: 1px solid #eee;
}
svg { width: 100%; height: 100%; display: block;}
.loading-tip, .empty-tip { 
  position: absolute; 
  top: 50%; left: 50%; 
  transform: translate(-50%, -50%); 
  color: #999; 
  font-size: 13px; 
  text-align: center;
}
</style>