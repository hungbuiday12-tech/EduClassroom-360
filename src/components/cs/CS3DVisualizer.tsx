import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Binary,
  Box,
  Camera,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Cuboid,
  Download,
  FileJson,
  GitBranch,
  GitFork,
  Grid3X3,
  Layers,
  Maximize2,
  Minimize2,
  Network,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Workflow
} from 'lucide-react';
import {
  captureCanvasPng,
  exportJsonFile,
  exportRowsToCsv,
  RecordVideoButton,
  useCanvasRecorder
} from '../common/SimProToolkit';
import { useSimFullscreen } from '../common/SimFullscreenShell';
import { useLanguage } from '../../context/LanguageContext';
import { useBackgroundTheme } from '../../context/BackgroundContext';
import { useRemoteController } from '../../context/RemoteControllerContext';
import { applySphericalOrbitDelta, subscribeRemoteCommand } from '../../lib/remoteControlBus';
import {
  createPostProcessingPipeline,
  PostProcessPipeline,
  createTroikaLabel,
  updateBillboardLabels,
  GPUParticlePool,
  OptimizedTrail,
} from '../../lib/three3DEnhancements';
import { CsStepAiTutorPanel } from './CsStepAiTutorPanel';

export type CS3DSimMode =
  | 'sort_3d'
  | 'bst_3d'
  | 'graph_3d'
  | 'maze_3d'
  | 'stack_queue_3d'
  | 'segtree_3d'
  | 'trie_3d'
  | 'dp_table_3d'
  | 'flow_network_3d'
  | 'spatial_octree_3d';

interface CS3DVisualizerProps {
  onBack?: () => void;
  initialMode?: CS3DSimMode;
}

interface SegNodeFrame {
  id: number;
  l: number;
  r: number;
  val: number;
  x: number;
  y: number;
  z: number;
  parentIdx: number;
  status: 'idle' | 'split' | 'cover' | 'skip';
}

interface TrieNodeFrame {
  char: string;
  x: number;
  y: number;
  z: number;
  parentIdx: number;
  isEnd: boolean;
  word?: string;
}

interface FlowEdgeFrame {
  u: number;
  v: number;
  cap: number;
  flow: number;
}

interface WatchVar {
  name: string;
  value: string;
  highlight?: 'info' | 'active' | 'success' | 'warn';
}

interface StepFrame {
  label: string;
  codeLine: number;
  watchVars?: WatchVar[];
  // sort_3d
  arr?: number[];
  compareIdx?: [number, number];
  pivotIdx?: number;
  sortedIdx?: number[];
  // bst_3d
  bstNodes?: { val: number; x: number; y: number; z: number; parentIdx: number }[];
  bstActive?: number[];
  bstFound?: number;
  // graph_3d
  graphPositions?: [number, number, number][];
  graphEdges?: [number, number, number][];
  graphDirected?: boolean;
  graphDist?: number[];
  graphVisited?: boolean[];
  graphCurrent?: number;
  graphActiveEdge?: [number, number];
  // maze_3d
  mazeWalls?: number[][];
  mazeVisited?: boolean[][];
  mazeFrontier?: [number, number][];
  mazePath?: [number, number][];
  // stack_queue_3d
  sqItems?: number[];
  sqKind?: 'stack' | 'queue';
  sqHighlightIdx?: number;
  // segtree_3d
  segNodes?: SegNodeFrame[];
  segTotal?: number;
  // trie_3d
  trieNodes?: TrieNodeFrame[];
  trieActivePath?: number[];
  trieFoundIdx?: number;
  // dp_table_3d
  dpGrid?: number[][];
  dpRows?: number;
  dpCols?: number;
  dpCur?: [number, number];
  dpDeps?: [number, number][];
  dpTrace?: [number, number][];
  // flow_network_3d
  flowEdges?: FlowEdgeFrame[];
  flowAugPath?: number[];
  flowTotal?: number;
  // spatial_octree_3d
  octObstacles?: string[];
  octStart?: [number, number, number];
  octGoal?: [number, number, number];
  octVisited?: [number, number, number][];
  octFrontier?: [number, number, number][];
  octPath?: [number, number, number][];
  octCurrent?: [number, number, number];
}

interface ModeMeta {
  id: CS3DSimMode;
  codeTag: string;
  titleVi: string;
  titleEn: string;
  tag: string;
  accent: string;
  code: string[];
  mergeCode?: string[];
  icon: React.FC<{ className?: string }>;
}

const MODE_CATALOG: ModeMeta[] = [
  {
    id: 'sort_3d',
    codeTag: '3D-SORT',
    titleVi: 'Tháp Sắp Xếp 3D',
    titleEn: '3D Sorting Pillars',
    tag: 'O(N log N)',
    accent: '#10b981',
    icon: Layers,
    code: [
      'void quickSort(vector<int>& a, int l, int r) {',
      '  if (l >= r) return;',
      '  int pivot = a[r], i = l;',
      '  for (int j = l; j < r; j++)',
      '    if (a[j] < pivot) swap(a[i++], a[j]);',
      '  swap(a[i], a[r]); // Đặt pivot đúng vị trí',
      '  quickSort(a, l, i - 1); quickSort(a, i + 1, r);',
      '}'
    ],
    mergeCode: [
      'void mergeSort(vector<int>& a, int l, int r) {',
      '  if (l >= r) return;',
      '  int mid = (l + r) / 2;',
      '  mergeSort(a, l, mid);',
      '  mergeSort(a, mid + 1, r);',
      '  mergeTwoHalves(a, l, mid, r); // Trộn 2 nửa tăng dần',
      '}'
    ]
  },
  {
    id: 'bst_3d',
    codeTag: '3D-BST',
    titleVi: 'Cây BST 3D',
    titleEn: '3D Binary Search Tree',
    tag: 'O(log N)',
    accent: '#38bdf8',
    icon: GitFork,
    code: [
      'Node* searchBST(Node* root, int key) {',
      '  if (!root || root->val == key) return root;',
      '  if (key < root->val)',
      '    return searchBST(root->left, key);',
      '  return searchBST(root->right, key);',
      '}'
    ]
  },
  {
    id: 'graph_3d',
    codeTag: '3D-GRAPH',
    titleVi: 'Đồ Thị Dijkstra 3D',
    titleEn: '3D Dijkstra Graph',
    tag: 'O((V+E) log V)',
    accent: '#22d3ee',
    icon: Network,
    code: [
      'dist[S] = 0; pq.push({0, S});',
      'while (!pq.empty()) {',
      '  auto [d, u] = pq.top(); pq.pop();',
      '  for (auto [v, w] : adj[u])',
      '    if (dist[u] + w < dist[v])',
      '      dist[v] = dist[u] + w, pq.push({dist[v], v});',
      '}'
    ]
  },
  {
    id: 'maze_3d',
    codeTag: '3D-MAZE',
    titleVi: 'Mê Cung BFS 3D',
    titleEn: '3D Voxel Maze BFS',
    tag: 'O(R · C)',
    accent: '#34d399',
    icon: Grid3X3,
    code: [
      'q.push({0, 0}); visited[0][0] = true;',
      'while (!q.empty()) {',
      '  auto [r, c] = q.front(); q.pop();',
      '  if (r == R-1 && c == C-1) break; // Đích!',
      '  for (auto [dr, dc] : dirs4)',
      '    if (canVisit(r+dr, c+dc)) q.push({r+dr, c+dc});',
      '}'
    ]
  },
  {
    id: 'stack_queue_3d',
    codeTag: '3D-SQ',
    titleVi: 'Stack & Queue 3D',
    titleEn: '3D Stack & Queue',
    tag: 'O(1) Ops',
    accent: '#f59e0b',
    icon: Box,
    code: [
      '// Stack LIFO: push() / pop() trên đỉnh',
      'st.push(val); top = st.top(); st.pop();',
      '// Queue FIFO: push() cuối, pop() đầu hàng',
      'q.push(val); front = q.front(); q.pop();'
    ]
  },
  {
    id: 'segtree_3d',
    codeTag: '3D-SEG',
    titleVi: 'Segment Tree 3D',
    titleEn: '3D Segment Tree',
    tag: 'O(log N)',
    accent: '#a78bfa',
    icon: Binary,
    code: [
      'int query(int id, int l, int r, int ql, int qr) {',
      '  if (qr < l || r < ql) return 0; // SKIP',
      '  if (ql <= l && r <= qr) return st[id]; // COVER',
      '  int mid = (l + r) / 2; // SPLIT',
      '  return query(2*id, l, mid, ql, qr)',
      '       + query(2*id+1, mid+1, r, ql, qr);',
      '}'
    ]
  },
  {
    id: 'trie_3d',
    codeTag: '3D-TRIE',
    titleVi: 'Cây Tiền Tố Trie 3D',
    titleEn: '3D Trie Prefix Tree',
    tag: 'O(|S|)',
    accent: '#2dd4bf',
    icon: GitBranch,
    code: [
      'bool searchTrie(Node* root, string s) {',
      '  Node* cur = root;',
      '  for (char c : s) {',
      '    if (!cur->next[c - \'A\']) return false;',
      '    cur = cur->next[c - \'A\'];',
      '  }',
      '  return cur->isEnd;',
      '}'
    ]
  },
  {
    id: 'dp_table_3d',
    codeTag: '3D-DP',
    titleVi: 'Bảng QHĐ Knapsack 3D',
    titleEn: '3D DP Elevation Grid',
    tag: 'O(N · W)',
    accent: '#f472b6',
    icon: Layers,
    code: [
      'for (int i = 1; i <= N; i++) {',
      '  for (int w = 0; w <= W; w++) {',
      '    dp[i][w] = dp[i-1][w]; // Không chọn',
      '    if (w >= wt[i]) // Chọn vật i',
      '      dp[i][w] = max(dp[i][w], dp[i-1][w-wt[i]] + val[i]);',
      '  }',
      '}'
    ]
  },
  {
    id: 'flow_network_3d',
    codeTag: '3D-FLOW',
    titleVi: 'Luồng Cực Đại MaxFlow 3D',
    titleEn: '3D Max Flow Network',
    tag: 'O(V · E²)',
    accent: '#06b6d4',
    icon: Workflow,
    code: [
      'while (int pushed = bfsAugment(S, T, parent)) {',
      '  totalFlow += pushed;',
      '  for (int v = T; v != S; v = parent[v]) {',
      '    int u = parent[v];',
      '    flow[u][v] += pushed; flow[v][u] -= pushed;',
      '  }',
      '}'
    ]
  },
  {
    id: 'spatial_octree_3d',
    codeTag: '3D-OCT',
    titleVi: 'Octree & A* 3D Voxel',
    titleEn: '3D Octree A* Search',
    tag: 'O(E log V)',
    accent: '#fbbf24',
    icon: Cuboid,
    code: [
      'pq.push({h(S), 0, S}); // f = g + h',
      'while (!pq.empty()) {',
      '  auto u = pq.top(); pq.pop();',
      '  if (u == Goal) return reconstructPath();',
      '  for (auto v : neighbors6(u))',
      '    if (g[u] + 1 < g[v]) pq.push({g[u]+1+h(v), v});',
      '}'
    ]
  }
];

const DEFAULT_GRAPH_EDGES_TEXT = [
  '0 1 4',
  '0 2 2',
  '2 1 1',
  '1 3 5',
  '2 4 7',
  '2 3 8',
  '3 4 2',
  '3 5 6',
  '4 5 3'
].join('\n');

const DEFAULT_MAZE_WALLS: number[][] = [
  [0, 0, 1, 0, 0, 0, 0],
  [0, 1, 1, 0, 1, 1, 0],
  [0, 0, 0, 0, 1, 0, 0],
  [1, 1, 0, 1, 1, 0, 1],
  [0, 0, 0, 0, 0, 0, 0],
  [0, 1, 1, 1, 0, 1, 0],
  [0, 0, 0, 1, 0, 0, 0]
];

const FLOW_NODES_3D: [number, number, number][] = [
  [-3.2, 1.65, 0],
  [-1.1, 2.75, 1.15],
  [-1.1, 0.7, -1.15],
  [1.1, 2.75, -1.1],
  [1.1, 0.7, 1.15],
  [3.2, 1.65, 0]
];

const DEFAULT_FLOW_EDGES_TEXT = [
  '0 1 10',
  '0 2 8',
  '1 2 3',
  '1 3 7',
  '2 4 9',
  '3 4 4',
  '3 5 8',
  '4 5 10'
].join('\n');

const DEFAULT_OCTREE_OBSTACLES = [
  '1,0,0', '1,1,0', '1,1,1', '2,1,1', '2,2,1', '1,2,2', '2,2,2', '2,1,2', '0,2,1', '2,3,1'
];

// Reusable temp vectors for cylinder edge alignment (Zero GC inside render loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecDir = new THREE.Vector3();
const _vecMid = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _edgeQuat = new THREE.Quaternion();

function alignCylinderEdge(
  mesh: THREE.Mesh,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  radiusScale = 1
) {
  _vecA.set(ax, ay, az);
  _vecB.set(bx, by, bz);
  _vecDir.subVectors(_vecB, _vecA);
  const len = _vecDir.length();
  if (len < 1e-4) {
    mesh.visible = false;
    return;
  }
  _vecMid.addVectors(_vecA, _vecB).multiplyScalar(0.5);
  mesh.position.copy(_vecMid);
  _vecDir.divideScalar(len);
  _edgeQuat.setFromUnitVectors(_upAxis, _vecDir);
  mesh.quaternion.copy(_edgeQuat);
  mesh.scale.set(radiusScale, len, radiusScale);
}

function alignArrowCone(
  cone: THREE.Mesh,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  pullBack = 0.42
) {
  _vecA.set(ax, ay, az);
  _vecB.set(bx, by, bz);
  _vecDir.subVectors(_vecB, _vecA);
  const len = _vecDir.length();
  if (len < pullBack + 0.15) {
    cone.visible = false;
    return;
  }
  _vecDir.divideScalar(len);
  cone.position.copy(_vecB).addScaledVector(_vecDir, -pullBack);
  _edgeQuat.setFromUnitVectors(_upAxis, _vecDir);
  cone.quaternion.copy(_edgeQuat);
  cone.visible = true;
}

function createCyberStageTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  bg.addColorStop(0, '#0c2340');
  bg.addColorStop(0.45, '#071428');
  bg.addColorStop(1, '#030814');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Fine blueprint sub-grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  const subStep = size / 32;
  for (let i = 0; i <= 32; i++) {
    const p = i * subStep;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major emerald coordinate lines
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
  ctx.lineWidth = 1.6;
  const majStep = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * majStep;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Concentric radar rings
  [0.16, 0.28, 0.4, 0.48].forEach((rFrac, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * rFrac, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(34, 211, 238, 0.24)' : 'rgba(16, 185, 129, 0.28)';
    ctx.lineWidth = idx === 3 ? 3 : 1.5;
    if (idx === 1) ctx.setLineDash([8, 8]);
    else ctx.setLineDash([]);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Degree tick marks along outer circle
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const r0 = size * (deg % 45 === 0 ? 0.455 : 0.468);
    const r1 = size * 0.48;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
    ctx.lineTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
    ctx.strokeStyle = deg % 45 === 0 ? 'rgba(52, 211, 153, 0.65)' : 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = deg % 45 === 0 ? 2.4 : 1.2;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// =========================================================================
// INPUT PARSERS (Matching 2D flexibility)
// =========================================================================
function parseIntArrayText(text: string, minLen = 2, maxLen = 14, minVal = 1, maxVal = 20): number[] {
  const nums = text
    .split(/[\s,;]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n))
    .map((n) => Math.max(minVal, Math.min(maxVal, Math.round(n))));
  if (nums.length < minLen) return [7, 3, 9, 2, 6, 4, 8, 5, 1];
  return nums.slice(0, maxLen);
}

function parseUniqueIntArrayText(text: string, fallback: number[], maxLen = 15): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const part of text.split(/[\s,;]+/)) {
    const n = Number(part.trim());
    if (Number.isFinite(n)) {
      const val = Math.max(-99, Math.min(999, Math.round(n)));
      if (!seen.has(val)) {
        seen.add(val);
        out.push(val);
        if (out.length >= maxLen) break;
      }
    }
  }
  return out.length >= 2 ? out : fallback;
}

function parseGraphEdgesText(text: string): { nodeCount: number; edges: [number, number, number][] } {
  const edges: [number, number, number][] = [];
  let maxNode = 5;
  for (const rawLine of text.split('\n')) {
    const tokens = rawLine.trim().split(/[\s,;]+/).filter(Boolean);
    if (tokens.length < 2) continue;
    const parseNode = (tok: string): number => {
      if (/^[A-Ha-h]$/.test(tok)) return tok.toUpperCase().charCodeAt(0) - 65;
      const num = Number(tok.replace(/^[Vv]/, ''));
      return Number.isFinite(num) ? Math.round(num) : -1;
    };
    const u = parseNode(tokens[0]);
    const v = parseNode(tokens[1]);
    const w = tokens.length >= 3 && Number.isFinite(Number(tokens[2])) ? Math.max(1, Math.min(99, Math.round(Number(tokens[2])))) : 1;
    if (u >= 0 && u <= 7 && v >= 0 && v <= 7 && u !== v) {
      edges.push([u, v, w]);
      maxNode = Math.max(maxNode, u, v);
      if (edges.length >= 18) break;
    }
  }
  if (edges.length === 0) {
    return {
      nodeCount: 6,
      edges: [
        [0, 1, 4], [0, 2, 2], [2, 1, 1], [1, 3, 5],
        [2, 4, 7], [2, 3, 8], [3, 4, 2], [3, 5, 6], [4, 5, 3]
      ]
    };
  }
  return { nodeCount: Math.min(8, maxNode + 1), edges };
}

function computeGraphPositions(nodeCount: number): [number, number, number][] {
  if (nodeCount === 6) {
    return [
      [-2.8, 1.2, 0.4],
      [-1.05, 2.35, -1.35],
      [-0.95, 0.6, 1.55],
      [1.05, 2.45, 1.05],
      [1.1, 0.65, -1.35],
      [2.85, 1.45, 0.1]
    ];
  }
  return Array.from({ length: nodeCount }, (_, i) => {
    const angle = (i / nodeCount) * Math.PI * 2 - Math.PI * 0.75;
    const r = 2.65;
    const y = 1.45 + Math.sin(i * 1.9) * 0.85;
    return [+(Math.cos(angle) * r).toFixed(2), +y.toFixed(2), +(Math.sin(angle) * r).toFixed(2)];
  });
}

function parseDpItemsText(text: string): { w: number; v: number }[] {
  const items: { w: number; v: number }[] = [];
  for (const raw of text.split(/[,\n;]+/)) {
    const m = raw.trim().match(/^(\d+)\s*[:/\-xX\s]\s*(\d+)$/);
    if (!m) continue;
    const w = Math.max(1, Math.min(9, Number(m[1])));
    const v = Math.max(1, Math.min(20, Number(m[2])));
    items.push({ w, v });
    if (items.length >= 5) break;
  }
  return items.length >= 2
    ? items
    : [
        { w: 2, v: 3 },
        { w: 3, v: 4 },
        { w: 4, v: 5 },
        { w: 5, v: 8 }
      ];
}

function parseFlowEdgesText(text: string): { u: number; v: number; cap: number }[] {
  const edges: { u: number; v: number; cap: number }[] = [];
  for (const line of text.split('\n')) {
    const parts = line.trim().split(/[\s,;]+/).filter(Boolean);
    if (parts.length < 3) continue;
    const u = Math.round(Number(parts[0]));
    const v = Math.round(Number(parts[1]));
    const cap = Math.max(1, Math.min(30, Math.round(Number(parts[2]))));
    if (u >= 0 && u <= 5 && v >= 0 && v <= 5 && u !== v && Number.isFinite(cap)) {
      edges.push({ u, v, cap });
      if (edges.length >= 14) break;
    }
  }
  return edges.length > 0
    ? edges
    : [
        { u: 0, v: 1, cap: 10 },
        { u: 0, v: 2, cap: 8 },
        { u: 1, v: 2, cap: 3 },
        { u: 1, v: 3, cap: 7 },
        { u: 2, v: 4, cap: 9 },
        { u: 3, v: 4, cap: 4 },
        { u: 3, v: 5, cap: 8 },
        { u: 4, v: 5, cap: 10 }
      ];
}

// =========================================================================
// STEP GENERATORS (Dynamic with User Inputs + Watch Variables)
// =========================================================================
function buildQuickSortSteps(initial: number[]): StepFrame[] {
  const a = [...initial];
  const sorted = new Set<number>();
  const frames: StepFrame[] = [
    {
      label: `QuickSort · Khởi tạo mảng [${a.join(', ')}]`,
      codeLine: 0,
      arr: [...a],
      sortedIdx: [],
      watchVars: [
        { name: 'n', value: String(a.length), highlight: 'info' },
        { name: 'a[]', value: `[${a.join(', ')}]` }
      ]
    }
  ];

  const qs = (l: number, r: number) => {
    if (l >= r) {
      if (l === r && l >= 0 && l < a.length) sorted.add(l);
      return;
    }
    const pivot = a[r];
    let i = l;
    frames.push({
      label: `Chọn pivot = a[${r}] = ${pivot} trên đoạn [${l}..${r}]`,
      codeLine: 2,
      arr: [...a],
      pivotIdx: r,
      sortedIdx: Array.from(sorted),
      watchVars: [
        { name: '[l..r]', value: `[${l}..${r}]`, highlight: 'info' },
        { name: 'pivot', value: `a[${r}] = ${pivot}`, highlight: 'active' },
        { name: 'i', value: String(i) }
      ]
    });
    for (let j = l; j < r; j++) {
      frames.push({
        label: `So sánh a[${j}] (${a[j]}) < pivot (${pivot})`,
        codeLine: 4,
        arr: [...a],
        compareIdx: [i, j],
        pivotIdx: r,
        sortedIdx: Array.from(sorted),
        watchVars: [
          { name: 'i, j', value: `i=${i}, j=${j}`, highlight: 'warn' },
          { name: 'a[j] vs pivot', value: `${a[j]} vs ${pivot}`, highlight: 'active' },
          { name: 'a[]', value: `[${a.join(', ')}]` }
        ]
      });
      if (a[j] < pivot) {
        if (i !== j) {
          const tmp = a[i];
          a[i] = a[j];
          a[j] = tmp;
          frames.push({
            label: `Hoán đổi a[${i}] ↔ a[${j}]`,
            codeLine: 4,
            arr: [...a],
            compareIdx: [i, j],
            pivotIdx: r,
            sortedIdx: Array.from(sorted),
            watchVars: [
              { name: 'swap', value: `a[${i}] ↔ a[${j}]`, highlight: 'warn' },
              { name: 'pivot', value: String(pivot), highlight: 'active' },
              { name: 'a[]', value: `[${a.join(', ')}]` }
            ]
          });
        }
        i++;
      }
    }
    const tmp = a[i];
    a[i] = a[r];
    a[r] = tmp;
    sorted.add(i);
    frames.push({
      label: `Đưa pivot ${pivot} vào đúng vị trí chốt i = ${i}`,
      codeLine: 5,
      arr: [...a],
      pivotIdx: i,
      sortedIdx: Array.from(sorted),
      watchVars: [
        { name: 'chốt pivot', value: `a[${i}] = ${pivot}`, highlight: 'success' },
        { name: 'đã cố định', value: `${sorted.size}/${a.length}` },
        { name: 'a[]', value: `[${a.join(', ')}]` }
      ]
    });
    qs(l, i - 1);
    qs(i + 1, r);
  };

  qs(0, a.length - 1);
  for (let k = 0; k < a.length; k++) sorted.add(k);
  frames.push({
    label: `Hoàn tất QuickSort: [${a.join(', ')}]`,
    codeLine: 7,
    arr: [...a],
    sortedIdx: Array.from(sorted),
    watchVars: [
      { name: 'trạng thái', value: 'ĐÃ SẮP XẾP', highlight: 'success' },
      { name: 'a[]', value: `[${a.join(', ')}]`, highlight: 'success' }
    ]
  });
  return frames;
}

function buildMergeSortSteps(initial: number[]): StepFrame[] {
  const a = [...initial];
  const frames: StepFrame[] = [
    {
      label: `MergeSort · Khởi tạo mảng [${a.join(', ')}]`,
      codeLine: 0,
      arr: [...a],
      sortedIdx: [],
      watchVars: [
        { name: 'n', value: String(a.length), highlight: 'info' },
        { name: 'a[]', value: `[${a.join(', ')}]` }
      ]
    }
  ];

  const ms = (l: number, r: number) => {
    if (l >= r) return;
    const mid = (l + r) >> 1;
    frames.push({
      label: `Chia đôi đoạn [${l}..${r}] tại mid = ${mid}`,
      codeLine: 2,
      arr: [...a],
      compareIdx: [l, r],
      pivotIdx: mid,
      sortedIdx: [],
      watchVars: [
        { name: '[l..r]', value: `[${l}..${r}]`, highlight: 'info' },
        { name: 'mid', value: String(mid), highlight: 'active' }
      ]
    });
    ms(l, mid);
    ms(mid + 1, r);

    const left = a.slice(l, mid + 1);
    const right = a.slice(mid + 1, r + 1);
    let i = 0;
    let j = 0;
    let k = l;
    while (i < left.length && j < right.length) {
      if (left[i] <= right[j]) {
        a[k] = left[i++];
      } else {
        a[k] = right[j++];
      }
      frames.push({
        label: `Trộn đoạn [${l}..${r}]: ghi a[${k}] = ${a[k]}`,
        codeLine: 5,
        arr: [...a],
        compareIdx: [k, Math.min(r, l + i + j)],
        sortedIdx: l === 0 && r === a.length - 1 ? Array.from({ length: k + 1 }, (_, x) => x) : [],
        watchVars: [
          { name: 'đang trộn', value: `[${l}..${mid}] + [${mid + 1}..${r}]`, highlight: 'info' },
          { name: 'ghi a[k]', value: `a[${k}] = ${a[k]}`, highlight: 'active' },
          { name: 'a[]', value: `[${a.join(', ')}]` }
        ]
      });
      k++;
    }
    while (i < left.length) {
      a[k] = left[i++];
      k++;
    }
    while (j < right.length) {
      a[k] = right[j++];
      k++;
    }
    frames.push({
      label: `Hoàn tất trộn đoạn [${l}..${r}] → [${a.slice(l, r + 1).join(', ')}]`,
      codeLine: 5,
      arr: [...a],
      sortedIdx: Array.from({ length: r - l + 1 }, (_, idx) => l + idx),
      watchVars: [
        { name: 'đoạn đã trộn', value: `[${l}..${r}]`, highlight: 'success' },
        { name: 'a[]', value: `[${a.join(', ')}]` }
      ]
    });
  };

  ms(0, a.length - 1);
  frames.push({
    label: `Hoàn tất MergeSort: [${a.join(', ')}]`,
    codeLine: 6,
    arr: [...a],
    sortedIdx: a.map((_, idx) => idx),
    watchVars: [
      { name: 'trạng thái', value: 'ĐÃ SẮP XẾP', highlight: 'success' },
      { name: 'a[]', value: `[${a.join(', ')}]`, highlight: 'success' }
    ]
  });
  return frames;
}

function buildBstSteps(vals: number[], target: number): StepFrame[] {
  interface BNode {
    val: number;
    x: number;
    y: number;
    z: number;
    parentIdx: number;
    left: number;
    right: number;
  }
  const nodes: BNode[] = [];
  const insert = (v: number) => {
    if (nodes.length === 0) {
      nodes.push({ val: v, x: 0, y: 3.15, z: 0, parentIdx: -1, left: -1, right: -1 });
      return;
    }
    let cur = 0;
    let depth = 0;
    let span = 2.15;
    while (depth < 5) {
      depth++;
      if (v < nodes[cur].val) {
        if (nodes[cur].left === -1) {
          const idx = nodes.length;
          nodes[cur].left = idx;
          nodes.push({
            val: v,
            x: Math.max(-4.2, Math.min(4.2, nodes[cur].x - span)),
            y: Math.max(0.45, 3.15 - depth * 0.72),
            z: (depth % 2 === 0 ? 1 : -1) * 0.42,
            parentIdx: cur,
            left: -1,
            right: -1
          });
          return;
        }
        cur = nodes[cur].left;
      } else {
        if (nodes[cur].right === -1) {
          const idx = nodes.length;
          nodes[cur].right = idx;
          nodes.push({
            val: v,
            x: Math.max(-4.2, Math.min(4.2, nodes[cur].x + span)),
            y: Math.max(0.45, 3.15 - depth * 0.72),
            z: (depth % 2 === 0 ? 1 : -1) * 0.42,
            parentIdx: cur,
            left: -1,
            right: -1
          });
          return;
        }
        cur = nodes[cur].right;
      }
      span *= 0.56;
    }
  };
  vals.slice(0, 17).forEach(insert);

  const flat = nodes.map((n) => ({ val: n.val, x: n.x, y: n.y, z: n.z, parentIdx: n.parentIdx }));
  const frames: StepFrame[] = [
    {
      label: `Khởi tạo cây BST (${flat.length} nút) · Tìm key = ${target}`,
      codeLine: 0,
      bstNodes: flat,
      bstActive: [],
      watchVars: [
        { name: 'key', value: String(target), highlight: 'active' },
        { name: 'số nút', value: String(flat.length), highlight: 'info' }
      ]
    }
  ];
  let cur = 0;
  const path: number[] = [];
  while (cur !== -1) {
    path.push(cur);
    const nv = nodes[cur].val;
    if (nv === target) {
      frames.push({
        label: `Đã tìm thấy key = ${target} tại nút [${cur}]!`,
        codeLine: 1,
        bstNodes: flat,
        bstActive: [...path],
        bstFound: cur,
        watchVars: [
          { name: 'root->val', value: String(nv), highlight: 'success' },
          { name: 'độ sâu', value: `${path.length - 1}` },
          { name: 'kết quả', value: 'FOUND', highlight: 'success' }
        ]
      });
      return frames;
    }
    if (target < nv) {
      frames.push({
        label: `${target} < ${nv} → Rẽ sang nhánh TRÁI`,
        codeLine: 3,
        bstNodes: flat,
        bstActive: [...path],
        watchVars: [
          { name: 'root->val', value: String(nv), highlight: 'active' },
          { name: 'so sánh', value: `${target} < ${nv}`, highlight: 'info' },
          { name: 'nhánh đi', value: 'LEFT' }
        ]
      });
      cur = nodes[cur].left;
    } else {
      frames.push({
        label: `${target} > ${nv} → Rẽ sang nhánh PHẢI`,
        codeLine: 4,
        bstNodes: flat,
        bstActive: [...path],
        watchVars: [
          { name: 'root->val', value: String(nv), highlight: 'active' },
          { name: 'so sánh', value: `${target} > ${nv}`, highlight: 'info' },
          { name: 'nhánh đi', value: 'RIGHT' }
        ]
      });
      cur = nodes[cur].right;
    }
  }
  frames.push({
    label: `Không tồn tại key = ${target} trong cây BST.`,
    codeLine: 1,
    bstNodes: flat,
    bstActive: [...path],
    watchVars: [
      { name: 'key', value: String(target), highlight: 'warn' },
      { name: 'kết quả', value: 'NULL (Not Found)', highlight: 'warn' }
    ]
  });
  return frames;
}

function buildGraphDijkstraSteps(
  nodeCount: number,
  edges: [number, number, number][],
  startNode: number,
  directed: boolean
): StepFrame[] {
  const s = Math.max(0, Math.min(nodeCount - 1, startNode));
  const positions = computeGraphPositions(nodeCount);
  const dist = new Array(nodeCount).fill(Infinity);
  const visited = new Array(nodeCount).fill(false);
  dist[s] = 0;

  const fmtDist = () => dist.map((d, idx) => `V${idx}:${d === Infinity ? '∞' : d}`).join(' ');

  const frames: StepFrame[] = [
    {
      label: `Khởi tạo Dijkstra từ đỉnh V${s}: dist[V${s}] = 0`,
      codeLine: 0,
      graphPositions: positions,
      graphEdges: edges,
      graphDirected: directed,
      graphDist: [...dist],
      graphVisited: [...visited],
      graphCurrent: s,
      watchVars: [
        { name: 'Start S', value: `V${s}`, highlight: 'info' },
        { name: 'hướng', value: directed ? 'Có hướng' : 'Vô hướng' },
        { name: 'dist[]', value: fmtDist() }
      ]
    }
  ];

  for (let iter = 0; iter < nodeCount; iter++) {
    let u = -1;
    for (let i = 0; i < nodeCount; i++) {
      if (!visited[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break;
    visited[u] = true;
    frames.push({
      label: `Lấy đỉnh V${u} có dist=${dist[u]} nhỏ nhất ra khỏi Priority Queue`,
      codeLine: 2,
      graphPositions: positions,
      graphEdges: edges,
      graphDirected: directed,
      graphDist: [...dist],
      graphVisited: [...visited],
      graphCurrent: u,
      watchVars: [
        { name: 'đỉnh u', value: `V${u} (dist=${dist[u]})`, highlight: 'active' },
        { name: 'đã chốt', value: `${visited.filter(Boolean).length}/${nodeCount}`, highlight: 'success' },
        { name: 'dist[]', value: fmtDist() }
      ]
    });

    for (const [a, b, w] of edges) {
      const v = a === u ? b : !directed && b === u ? a : -1;
      if (v === -1) continue;
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        frames.push({
          label: `Nới lỏng cạnh (V${u}→V${v}, w=${w}): cập nhật dist[V${v}] = ${dist[v]}`,
          codeLine: 5,
          graphPositions: positions,
          graphEdges: edges,
          graphDirected: directed,
          graphDist: [...dist],
          graphVisited: [...visited],
          graphCurrent: u,
          graphActiveEdge: [u, v],
          watchVars: [
            { name: 'cạnh nới lỏng', value: `V${u} → V${v} (w=${w})`, highlight: 'warn' },
            { name: `dist[V${v}]`, value: String(dist[v]), highlight: 'success' },
            { name: 'dist[]', value: fmtDist() }
          ]
        });
      }
    }
  }
  frames.push({
    label: `Hoàn tất Dijkstra từ V${s}! Đã tính xong khoảng cách ngắn nhất.`,
    codeLine: 6,
    graphPositions: positions,
    graphEdges: edges,
    graphDirected: directed,
    graphDist: [...dist],
    graphVisited: [...visited],
    graphCurrent: nodeCount - 1,
    watchVars: [
      { name: 'trạng thái', value: 'HOÀN TẤT', highlight: 'success' },
      { name: 'dist[]', value: fmtDist(), highlight: 'info' }
    ]
  });
  return frames;
}

function buildMazeBfsSteps(walls: number[][]): StepFrame[] {
  const R = 7;
  const C = 7;
  const vis = Array.from({ length: R }, () => Array(C).fill(false));
  const parent: ([number, number] | null)[][] = Array.from({ length: R }, () => Array(C).fill(null));
  const q: [number, number][] = [[0, 0]];
  vis[0][0] = true;

  const cloneVis = () => vis.map((row) => [...row]);
  const frames: StepFrame[] = [
    {
      label: 'Bắt đầu loang BFS từ ô (0,0) → đích (6,6)',
      codeLine: 0,
      mazeWalls: walls,
      mazeVisited: cloneVis(),
      mazeFrontier: [[0, 0]],
      mazePath: [],
      watchVars: [
        { name: 'queue.size', value: '1', highlight: 'info' },
        { name: 'tọa độ', value: '(0, 0)' }
      ]
    }
  ];

  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1]
  ];
  let found = false;
  let stepWave = 0;
  while (q.length > 0 && !found) {
    const levelSize = q.length;
    const nextFrontier: [number, number][] = [];
    for (let k = 0; k < levelSize; k++) {
      const [r, c] = q.shift()!;
      if (r === R - 1 && c === C - 1) {
        found = true;
        break;
      }
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < R && nc >= 0 && nc < C && !vis[nr][nc] && walls[nr][nc] === 0) {
          vis[nr][nc] = true;
          parent[nr][nc] = [r, c];
          q.push([nr, nc]);
          nextFrontier.push([nr, nc]);
        }
      }
    }
    stepWave++;
    if (nextFrontier.length > 0) {
      frames.push({
        label: `Sóng BFS #${stepWave}: loang ${nextFrontier.length} ô biên mới`,
        codeLine: 5,
        mazeWalls: walls,
        mazeVisited: cloneVis(),
        mazeFrontier: nextFrontier,
        mazePath: [],
        watchVars: [
          { name: 'bước sóng', value: String(stepWave), highlight: 'info' },
          { name: 'biên mới', value: `${nextFrontier.length} ô`, highlight: 'active' },
          { name: 'queue.size', value: String(q.length) }
        ]
      });
    }
  }

  const path: [number, number][] = [];
  if (vis[R - 1][C - 1]) {
    let cur: [number, number] | null = [R - 1, C - 1];
    while (cur) {
      path.push(cur);
      cur = parent[cur[0]][cur[1]];
    }
    path.reverse();
    frames.push({
      label: `Tìm thấy đường ngắn nhất dài ${path.length - 1} bước!`,
      codeLine: 3,
      mazeWalls: walls,
      mazeVisited: cloneVis(),
      mazeFrontier: [],
      mazePath: path,
      watchVars: [
        { name: 'kết quả', value: 'ĐẾN ĐÍCH', highlight: 'success' },
        { name: 'độ dài', value: `${path.length - 1} bước`, highlight: 'success' }
      ]
    });
  } else {
    frames.push({
      label: 'Không có đường đi từ (0,0) đến (6,6) — Bị tường chắn kín!',
      codeLine: 1,
      mazeWalls: walls,
      mazeVisited: cloneVis(),
      mazeFrontier: [],
      mazePath: [],
      watchVars: [
        { name: 'kết quả', value: 'BỊ CHẶN', highlight: 'warn' },
        { name: 'gợi ý', value: 'Bấm mở ô tường ở lưới trên' }
      ]
    });
  }
  return frames;
}

function buildSegTreeSteps(
  baseArr: number[],
  op: 'query' | 'update',
  qlRaw: number,
  qrRaw: number,
  updIdxRaw: number,
  updVal: number
): StepFrame[] {
  const n = baseArr.length;
  const ql = Math.max(0, Math.min(n - 1, Math.min(qlRaw, qrRaw)));
  const qr = Math.max(0, Math.min(n - 1, Math.max(qlRaw, qrRaw)));
  const updIdx = Math.max(0, Math.min(n - 1, updIdxRaw));

  const nodes: SegNodeFrame[] = [];
  const valArr = new Array(n * 4 + 4).fill(0);
  const idxMap = new Map<number, number>();
  const build = (id: number, l: number, r: number, depth: number, parentIdx: number) => {
    const mid = (l + r) >> 1;
    const spanCenter = (l + r) / 2 - (n - 1) / 2;
    const myIdx = nodes.length;
    idxMap.set(id, myIdx);
    nodes.push({
      id,
      l,
      r,
      val: 0,
      x: spanCenter * 0.92,
      y: 3.15 - depth * 0.85,
      z: (depth % 2 === 0 ? 1 : -1) * 0.32,
      parentIdx,
      status: 'idle'
    });
    if (l === r) {
      valArr[id] = baseArr[l];
      nodes[myIdx].val = valArr[id];
      return;
    }
    build(id * 2, l, mid, depth + 1, myIdx);
    build(id * 2 + 1, mid + 1, r, depth + 1, myIdx);
    valArr[id] = valArr[id * 2] + valArr[id * 2 + 1];
    nodes[myIdx].val = valArr[id];
  };
  build(1, 0, n - 1, 0, -1);

  const statusMap = new Map<number, SegNodeFrame['status']>();
  const snapshot = (label: string, codeLine: number, total: number, vars: WatchVar[]): StepFrame => ({
    label,
    codeLine,
    segTotal: total,
    segNodes: nodes.map((nd) => ({
      ...nd,
      val: valArr[nd.id],
      status: statusMap.get(nd.id) || 'idle'
    })),
    watchVars: vars
  });

  if (op === 'update') {
    const frames: StepFrame[] = [
      snapshot(`Khởi tạo Segment Tree trên [${baseArr.join(', ')}] · Cập nhật a[${updIdx}] = ${updVal}`, 0, valArr[1], [
        { name: 'a[]', value: `[${baseArr.join(', ')}]`, highlight: 'info' },
        { name: 'mục tiêu', value: `a[${updIdx}] ← ${updVal}`, highlight: 'active' }
      ])
    ];
    const update = (id: number, l: number, r: number) => {
      if (l === r) {
        valArr[id] = updVal;
        statusMap.set(id, 'cover');
        frames.push(
          snapshot(`Cập nhật lá [${l}..${r}] = ${updVal}`, 2, valArr[1], [
            { name: 'nút lá', value: `id=${id} [${l}] = ${updVal}`, highlight: 'success' }
          ])
        );
        return;
      }
      statusMap.set(id, 'split');
      frames.push(
        snapshot(`Đi xuống nút [${l}..${r}] chứa chỉ số ${updIdx}`, 3, valArr[1], [
          { name: 'nút hiện tại', value: `[${l}..${r}]`, highlight: 'active' },
          { name: 'tổng gốc', value: String(valArr[1]) }
        ])
      );
      const mid = (l + r) >> 1;
      if (updIdx <= mid) update(id * 2, l, mid);
      else update(id * 2 + 1, mid + 1, r);
      valArr[id] = valArr[id * 2] + valArr[id * 2 + 1];
      statusMap.set(id, 'cover');
      frames.push(
        snapshot(`Tổng hợp ngược lên [${l}..${r}] = ${valArr[id]}`, 4, valArr[1], [
          { name: 'nút cập nhật', value: `[${l}..${r}] = ${valArr[id]}`, highlight: 'success' },
          { name: 'tổng gốc', value: String(valArr[1]), highlight: 'info' }
        ])
      );
    };
    update(1, 0, n - 1);
    return frames;
  }

  const frames: StepFrame[] = [
    snapshot(`Khởi tạo Segment Tree trên a = [${baseArr.join(', ')}] · Query [${ql}..${qr}]`, 0, 0, [
      { name: 'a[]', value: `[${baseArr.join(', ')}]`, highlight: 'info' },
      { name: '[ql..qr]', value: `[${ql}..${qr}]`, highlight: 'active' },
      { name: 'Sum', value: '0' }
    ])
  ];

  let runningSum = 0;
  const query = (id: number, l: number, r: number): number => {
    if (qr < l || r < ql) {
      statusMap.set(id, 'skip');
      frames.push(
        snapshot(`Nút [${l}..${r}] ngoài đoạn [${ql}..${qr}] → SKIP (trả về 0)`, 1, runningSum, [
          { name: 'nút', value: `[${l}..${r}]`, highlight: 'warn' },
          { name: 'trạng thái', value: 'SKIP', highlight: 'warn' },
          { name: 'Sum', value: String(runningSum) }
        ])
      );
      return 0;
    }
    if (ql <= l && r <= qr) {
      statusMap.set(id, 'cover');
      runningSum += valArr[id];
      frames.push(
        snapshot(`Nút [${l}..${r}] nằm trọn trong [${ql}..${qr}] → COVER (+${valArr[id]})`, 2, runningSum, [
          { name: 'nút', value: `[${l}..${r}] = ${valArr[id]}`, highlight: 'success' },
          { name: 'trạng thái', value: 'COVER', highlight: 'success' },
          { name: 'Sum', value: String(runningSum), highlight: 'info' }
        ])
      );
      return valArr[id];
    }
    statusMap.set(id, 'split');
    frames.push(
      snapshot(`Nút [${l}..${r}] giao một phần → SPLIT xuống 2 con`, 3, runningSum, [
        { name: 'nút', value: `[${l}..${r}]`, highlight: 'active' },
        { name: 'trạng thái', value: 'SPLIT', highlight: 'active' },
        { name: 'Sum', value: String(runningSum) }
      ])
    );
    const mid = (l + r) >> 1;
    return query(id * 2, l, mid) + query(id * 2 + 1, mid + 1, r);
  };

  const finalSum = query(1, 0, n - 1);
  frames.push(
    snapshot(`Hoàn tất truy vấn Sum[${ql}..${qr}] = ${finalSum}!`, 5, finalSum, [
      { name: 'đoạn', value: `[${ql}..${qr}]`, highlight: 'info' },
      { name: 'Sum cuối', value: String(finalSum), highlight: 'success' }
    ])
  );
  return frames;
}

function buildTrieSteps(dictWords: string[], rawWord: string): StepFrame[] {
  const dict = dictWords.length > 0 ? dictWords.slice(0, 7) : ['CODE', 'CORE', 'DATA', 'NODE', 'NET'];
  const word = (rawWord || dict[0]).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'CODE';

  interface TNode {
    char: string;
    depth: number;
    parentIdx: number;
    children: Record<string, number>;
    isEnd: boolean;
    word?: string;
    x: number;
    y: number;
    z: number;
  }
  const nodes: TNode[] = [
    { char: '*', depth: 0, parentIdx: -1, children: {}, isEnd: false, x: 0, y: 3.15, z: 0 }
  ];

  for (const w of dict) {
    let cur = 0;
    for (let i = 0; i < w.length; i++) {
      const ch = w[i];
      if (nodes[cur].children[ch] === undefined) {
        if (nodes.length >= 34) break;
        const idx = nodes.length;
        nodes[cur].children[ch] = idx;
        nodes.push({
          char: ch,
          depth: i + 1,
          parentIdx: cur,
          children: {},
          isEnd: false,
          x: 0,
          y: Math.max(0.35, 3.15 - (i + 1) * 0.65),
          z: 0
        });
      }
      cur = nodes[cur].children[ch];
    }
    nodes[cur].isEnd = true;
    nodes[cur].word = w;
  }

  const assignLayout = (idx: number, minX: number, maxX: number) => {
    const keys = Object.keys(nodes[idx].children).sort();
    nodes[idx].x = (minX + maxX) * 0.5;
    nodes[idx].z = idx === 0 ? 0 : Math.sin(idx * 1.45) * 0.65;
    if (keys.length === 0) return;
    const step = (maxX - minX) / keys.length;
    keys.forEach((k, kIdx) => {
      assignLayout(nodes[idx].children[k], minX + kIdx * step, minX + (kIdx + 1) * step);
    });
  };
  assignLayout(0, -3.4, 3.4);

  const flat: TrieNodeFrame[] = nodes.map((nd) => ({
    char: nd.char,
    x: nd.x,
    y: nd.y,
    z: nd.z,
    parentIdx: nd.parentIdx,
    isEnd: nd.isEnd,
    word: nd.word
  }));

  const frames: StepFrame[] = [
    {
      label: `Cây Trie từ điển [${dict.join(', ')}] · Tìm từ "${word}"`,
      codeLine: 1,
      trieNodes: flat,
      trieActivePath: [0],
      watchVars: [
        { name: 'từ điển', value: `${dict.length} từ (${flat.length} nút)`, highlight: 'info' },
        { name: 'tra cứu', value: `"${word}"`, highlight: 'active' }
      ]
    }
  ];

  let cur = 0;
  const path = [0];
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const nxt = nodes[cur].children[ch];
    if (nxt === undefined) {
      frames.push({
        label: `Không tìm thấy ký tự '${ch}' tại độ sâu ${i} → FALSE`,
        codeLine: 3,
        trieNodes: flat,
        trieActivePath: [...path],
        watchVars: [
          { name: 'ký tự lỗi', value: `'${ch}'`, highlight: 'warn' },
          { name: 'tiền tố khớp', value: word.slice(0, i) || '∅' },
          { name: 'kết quả', value: 'FALSE', highlight: 'warn' }
        ]
      });
      return frames;
    }
    cur = nxt;
    path.push(cur);
    frames.push({
      label: `Khớp ký tự '${ch}' → Di chuyển xuống nút [${cur}]`,
      codeLine: 4,
      trieNodes: flat,
      trieActivePath: [...path],
      watchVars: [
        { name: 'đã khớp', value: `"${word.slice(0, i + 1)}"`, highlight: 'active' },
        { name: 'độ sâu', value: String(i + 1), highlight: 'info' }
      ]
    });
  }

  frames.push({
    label: nodes[cur].isEnd
      ? `Từ "${word}" TỒN TẠI trọn vẹn (isEnd = true)!`
      : `"${word}" chỉ là tiền tố, chưa kết thúc từ (isEnd = false).`,
    codeLine: 6,
    trieNodes: flat,
    trieActivePath: [...path],
    trieFoundIdx: nodes[cur].isEnd ? cur : undefined,
    watchVars: [
      { name: 'từ kiểm tra', value: `"${word}"` },
      {
        name: 'isEnd',
        value: nodes[cur].isEnd ? 'TRUE (Tìm thấy)' : 'FALSE (Chỉ tiền tố)',
        highlight: nodes[cur].isEnd ? 'success' : 'warn'
      }
    ]
  });
  return frames;
}

function buildDpTable3DSteps(items: { w: number; v: number }[], capacity: number): StepFrame[] {
  const W = Math.max(2, Math.min(9, capacity));
  const N = items.length;
  const dp = Array.from({ length: N + 1 }, () => Array(W + 1).fill(0));
  const cloneDp = () => dp.map((row) => [...row]);

  const frames: StepFrame[] = [
    {
      label: `Khởi tạo lưới độ cao DP[0..${N}][0..${W}] = 0 (Knapsack 0/1)`,
      codeLine: 0,
      dpGrid: cloneDp(),
      dpRows: N + 1,
      dpCols: W + 1,
      dpCur: [0, 0],
      watchVars: [
        { name: 'số vật N', value: String(N), highlight: 'info' },
        { name: 'sức chứa W', value: String(W), highlight: 'info' }
      ]
    }
  ];

  for (let i = 1; i <= N; i++) {
    const { w: wi, v: vi } = items[i - 1];
    for (let w = 1; w <= W; w++) {
      const deps: [number, number][] = [[i - 1, w]];
      let best = dp[i - 1][w];
      let line = 2;
      if (w >= wi) {
        deps.push([i - 1, w - wi]);
        if (dp[i - 1][w - wi] + vi > best) {
          best = dp[i - 1][w - wi] + vi;
          line = 4;
        }
      }
      dp[i][w] = best;
      frames.push({
        label: `Vật #${i}(w=${wi}, v=${vi}), sức chứa w=${w} → dp[${i}][${w}] = ${best}`,
        codeLine: line,
        dpGrid: cloneDp(),
        dpRows: N + 1,
        dpCols: W + 1,
        dpCur: [i, w],
        dpDeps: deps,
        watchVars: [
          { name: `vật #${i}`, value: `w=${wi}, v=${vi}`, highlight: 'info' },
          { name: `dp[${i}][${w}]`, value: String(best), highlight: 'active' },
          { name: 'lựa chọn', value: line === 4 ? 'CHỌN VẬT' : 'GIỮ TRÊN', highlight: line === 4 ? 'success' : undefined }
        ]
      });
    }
  }

  const trace: [number, number][] = [];
  const chosen: number[] = [];
  let cw = W;
  for (let i = N; i >= 1; i--) {
    trace.push([i, cw]);
    if (dp[i][cw] !== dp[i - 1][cw]) {
      chosen.push(i);
      cw -= items[i - 1].w;
    }
  }
  trace.push([0, cw]);
  chosen.reverse();
  frames.push({
    label: `Hoàn tất Knapsack 3D! Giá trị tối ưu = ${dp[N][W]}`,
    codeLine: 4,
    dpGrid: cloneDp(),
    dpRows: N + 1,
    dpCols: W + 1,
    dpTrace: trace,
    watchVars: [
      { name: 'tổng giá trị', value: String(dp[N][W]), highlight: 'success' },
      { name: 'vật đã chọn', value: chosen.length > 0 ? chosen.map((x) => `#${x}`).join(', ') : 'Không', highlight: 'info' }
    ]
  });
  return frames;
}

function buildMaxFlowSteps(baseEdges: { u: number; v: number; cap: number }[]): StepFrame[] {
  const n = FLOW_NODES_3D.length;
  const edges: FlowEdgeFrame[] = baseEdges.map((e) => ({ ...e, flow: 0 }));
  const cloneEdges = () => edges.map((e) => ({ ...e }));

  const frames: StepFrame[] = [
    {
      label: `Mạng luồng 6 đỉnh S(0) → T(5): ${edges.length} ống dẫn, flow = 0`,
      codeLine: 0,
      flowEdges: cloneEdges(),
      flowTotal: 0,
      watchVars: [
        { name: 'MaxFlow', value: '0', highlight: 'info' },
        { name: 'số cạnh', value: String(edges.length) }
      ]
    }
  ];

  let totalFlow = 0;
  while (true) {
    const parentEdge = new Array<number>(n).fill(-1);
    const parentDir = new Array<number>(n).fill(0);
    const vis = new Array(n).fill(false);
    const q: number[] = [0];
    vis[0] = true;

    while (q.length > 0 && !vis[5]) {
      const u = q.shift()!;
      for (let ei = 0; ei < edges.length; ei++) {
        const e = edges[ei];
        if (e.u === u && !vis[e.v] && e.cap - e.flow > 0) {
          vis[e.v] = true;
          parentEdge[e.v] = ei;
          parentDir[e.v] = 1;
          q.push(e.v);
        } else if (e.v === u && !vis[e.u] && e.flow > 0) {
          vis[e.u] = true;
          parentEdge[e.u] = ei;
          parentDir[e.u] = -1;
          q.push(e.u);
        }
      }
    }

    if (!vis[5]) break;

    let pushed = Infinity;
    const augNodes: number[] = [];
    let cur = 5;
    while (cur !== 0) {
      augNodes.push(cur);
      const ei = parentEdge[cur];
      const dir = parentDir[cur];
      const e = edges[ei];
      pushed = Math.min(pushed, dir === 1 ? e.cap - e.flow : e.flow);
      cur = dir === 1 ? e.u : e.v;
    }
    augNodes.push(0);
    augNodes.reverse();

    frames.push({
      label: `Đường tăng luồng: ${augNodes.map((x) => (x === 0 ? 'S' : x === 5 ? 'T' : `N${x}`)).join(' → ')} (+${pushed})`,
      codeLine: 1,
      flowEdges: cloneEdges(),
      flowAugPath: augNodes,
      flowTotal: totalFlow,
      watchVars: [
        { name: 'đường tăng', value: augNodes.map((x) => (x === 0 ? 'S' : x === 5 ? 'T' : `N${x}`)).join('→'), highlight: 'active' },
        { name: 'bottleneck', value: `+${pushed}`, highlight: 'warn' },
        { name: 'MaxFlow', value: String(totalFlow) }
      ]
    });

    cur = 5;
    while (cur !== 0) {
      const ei = parentEdge[cur];
      const dir = parentDir[cur];
      edges[ei].flow += dir * pushed;
      cur = dir === 1 ? edges[ei].u : edges[ei].v;
    }
    totalFlow += pushed;

    frames.push({
      label: `Bơm thêm +${pushed} vào mạng → Tổng luồng = ${totalFlow}`,
      codeLine: 4,
      flowEdges: cloneEdges(),
      flowAugPath: augNodes,
      flowTotal: totalFlow,
      watchVars: [
        { name: 'vừa bơm', value: `+${pushed}`, highlight: 'success' },
        { name: 'MaxFlow', value: String(totalFlow), highlight: 'success' }
      ]
    });
  }

  frames.push({
    label: `Đạt Luồng Cực Đại (Max-Flow) = ${totalFlow}! Không còn đường tăng luồng.`,
    codeLine: 6,
    flowEdges: cloneEdges(),
    flowTotal: totalFlow,
    watchVars: [
      { name: 'MaxFlow cuối', value: String(totalFlow), highlight: 'success' },
      { name: 'trạng thái', value: 'MAX CUT ĐẠT', highlight: 'info' }
    ]
  });
  return frames;
}

function buildSpatialOctreeSteps(
  obstaclesList: string[],
  startCoord: [number, number, number],
  goalCoord: [number, number, number]
): StepFrame[] {
  const N = 4;
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const obsSet = new Set(obstaclesList);
  obsSet.delete(key(startCoord[0], startCoord[1], startCoord[2]));
  obsSet.delete(key(goalCoord[0], goalCoord[1], goalCoord[2]));
  const cleanObs = Array.from(obsSet);

  const gScore = new Map<string, number>();
  const parent = new Map<string, [number, number, number]>();
  const closed = new Set<string>();
  const closedArr: [number, number, number][] = [];
  const openSet = new Map<string, { x: number; y: number; z: number; f: number }>();

  const h = (x: number, y: number, z: number) =>
    Math.abs(goalCoord[0] - x) + Math.abs(goalCoord[1] - y) + Math.abs(goalCoord[2] - z);

  const sKey = key(startCoord[0], startCoord[1], startCoord[2]);
  const gKey = key(goalCoord[0], goalCoord[1], goalCoord[2]);
  gScore.set(sKey, 0);
  openSet.set(sKey, { x: startCoord[0], y: startCoord[1], z: startCoord[2], f: h(startCoord[0], startCoord[1], startCoord[2]) });

  const frames: StepFrame[] = [
    {
      label: `A* 3D trên lưới Octree 4×4×4: (${startCoord.join(',')}) → (${goalCoord.join(',')})`,
      codeLine: 0,
      octObstacles: cleanObs,
      octStart: startCoord,
      octGoal: goalCoord,
      octVisited: [],
      octFrontier: [startCoord],
      octPath: [],
      octCurrent: startCoord,
      watchVars: [
        { name: 'Start', value: `(${startCoord.join(',')})`, highlight: 'info' },
        { name: 'Goal', value: `(${goalCoord.join(',')})`, highlight: 'active' },
        { name: 'h(Start)', value: String(h(startCoord[0], startCoord[1], startCoord[2])) }
      ]
    }
  ];

  const dirs = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [-1, 0, 0],
    [0, -1, 0],
    [0, 0, -1]
  ];

  while (openSet.size > 0) {
    let bestKey = '';
    let bestItem: { x: number; y: number; z: number; f: number } | null = null;
    for (const [k, item] of openSet.entries()) {
      if (!bestItem || item.f < bestItem.f) {
        bestItem = item;
        bestKey = k;
      }
    }
    if (!bestItem) break;
    openSet.delete(bestKey);
    closed.add(bestKey);
    closedArr.push([bestItem.x, bestItem.y, bestItem.z]);

    if (bestKey === gKey) {
      const path: [number, number, number][] = [];
      let curK = gKey;
      let curCoord: [number, number, number] | undefined = goalCoord;
      while (curCoord) {
        path.push(curCoord);
        curCoord = parent.get(curK);
        if (curCoord) curK = key(curCoord[0], curCoord[1], curCoord[2]);
      }
      path.reverse();
      frames.push({
        label: `A* chạm đích (${goalCoord.join(',')})! Đường tối ưu ${path.length - 1} bước Voxel`,
        codeLine: 3,
        octObstacles: cleanObs,
        octStart: startCoord,
        octGoal: goalCoord,
        octVisited: [...closedArr],
        octFrontier: [],
        octPath: path,
        octCurrent: goalCoord,
        watchVars: [
          { name: 'kết quả', value: 'ĐẾN ĐÍCH', highlight: 'success' },
          { name: 'độ dài', value: `${path.length - 1} bước`, highlight: 'success' },
          { name: 'đã duyệt', value: `${closedArr.length} voxel` }
        ]
      });
      return frames;
    }

    const gCur = gScore.get(bestKey) ?? 0;
    for (const [dx, dy, dz] of dirs) {
      const nx = bestItem.x + dx;
      const ny = bestItem.y + dy;
      const nz = bestItem.z + dz;
      if (nx < 0 || nx >= N || ny < 0 || ny >= N || nz < 0 || nz >= N) continue;
      const nk = key(nx, ny, nz);
      if (obsSet.has(nk) || closed.has(nk)) continue;
      const tentG = gCur + 1;
      if (tentG < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, tentG);
        parent.set(nk, [bestItem.x, bestItem.y, bestItem.z]);
        openSet.set(nk, { x: nx, y: ny, z: nz, f: tentG + h(nx, ny, nz) });
      }
    }

    frames.push({
      label: `Mở rộng Voxel (${bestItem.x},${bestItem.y},${bestItem.z}) · f = ${bestItem.f}`,
      codeLine: 5,
      octObstacles: cleanObs,
      octStart: startCoord,
      octGoal: goalCoord,
      octVisited: [...closedArr],
      octFrontier: Array.from(openSet.values()).map((it) => [it.x, it.y, it.z]),
      octPath: [],
      octCurrent: [bestItem.x, bestItem.y, bestItem.z],
      watchVars: [
        { name: 'Voxel u', value: `(${bestItem.x},${bestItem.y},${bestItem.z})`, highlight: 'active' },
        { name: 'f = g + h', value: `${bestItem.f} (g=${gCur}, h=${bestItem.f - gCur})`, highlight: 'info' },
        { name: 'OpenSet', value: `${openSet.size} ô` }
      ]
    });
  }

  frames.push({
    label: 'Không tìm thấy đường đi trong Octree — Đường tới đích bị chặn!',
    codeLine: 1,
    octObstacles: cleanObs,
    octStart: startCoord,
    octGoal: goalCoord,
    octVisited: [...closedArr],
    octFrontier: [],
    octPath: [],
    watchVars: [
      { name: 'kết quả', value: 'BỊ CHẶN', highlight: 'warn' }
    ]
  });
  return frames;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|Software|Basic Render/i.test(r);
  } catch {
    return false;
  }
}

const cyberInputCls =
  'px-2.5 py-1.5 rounded-lg border border-cyan-500/35 bg-[#020710] font-mono text-xs text-emerald-100 placeholder-slate-500 focus:border-emerald-400 focus:outline-none';
const cyberBtnCls =
  'px-2.5 py-1.5 rounded-lg border border-cyan-500/30 bg-[#081529] text-xs font-bold text-cyan-200 hover:border-emerald-400/60 hover:text-white transition-colors cursor-pointer whitespace-nowrap';
const cyberSegWrapCls = 'inline-flex rounded-lg bg-[#020710] border border-cyan-500/25 p-0.5';
const cyberSegBtnCls = (active: boolean) =>
  `px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
    active ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
  }`;

export const CS3DVisualizer: React.FC<CS3DVisualizerProps> = ({ onBack, initialMode = 'sort_3d' }) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const { perfMode } = useBackgroundTheme();
  const { openModal: openRemoteModal, controllerCount } = useRemoteController();

  const [mode, setMode] = useState<CS3DSimMode>(initialMode);

  // User-customizable inputs per 3D mode (matching 2D AlgorithmVisualizer!)
  const [sortAlgo, setSortAlgo] = useState<'quicksort' | 'mergesort'>('quicksort');
  const [sortText, setSortText] = useState<string>('7, 3, 9, 2, 6, 4, 8, 5, 1');

  const [bstArrText, setBstArrText] = useState<string>('50, 28, 74, 15, 40, 62, 88, 9, 21, 35, 46, 58, 69, 81, 95');
  const [bstTargetInput, setBstTargetInput] = useState<number>(46);

  const [graphEdgeText, setGraphEdgeText] = useState<string>(DEFAULT_GRAPH_EDGES_TEXT);
  const [graphStart, setGraphStart] = useState<number>(0);
  const [graphDirected, setGraphDirected] = useState<boolean>(false);

  const [mazeWalls, setMazeWalls] = useState<number[][]>(() => DEFAULT_MAZE_WALLS.map((r) => [...r]));

  const [sqKind, setSqKind] = useState<'stack' | 'queue'>('stack');
  const [sqItems, setSqItems] = useState<number[]>([12, 25, 38, 44]);
  const [sqPushInput, setSqPushInput] = useState<number>(52);
  const [sqLabel, setSqLabel] = useState<string>('Khởi tạo cấu trúc Stack/Queue 3D');

  const [segArrText, setSegArrText] = useState<string>('3, 1, 4, 1, 5, 9, 2, 6');
  const [segOp, setSegOp] = useState<'query' | 'update'>('query');
  const [segQL, setSegQL] = useState<number>(1);
  const [segQR, setSegQR] = useState<number>(5);
  const [segUpdIdx, setSegUpdIdx] = useState<number>(3);
  const [segUpdVal, setSegUpdVal] = useState<number>(10);

  const [trieDictText, setTrieDictText] = useState<string>('CODE, CORE, DATA, NODE, NET');
  const [trieWord, setTrieWord] = useState<string>('CODE');

  const [dpItemsText, setDpItemsText] = useState<string>('2:3, 3:4, 4:5, 5:8');
  const [dpCapacity, setDpCapacity] = useState<number>(7);

  const [flowEdgeText, setFlowEdgeText] = useState<string>(DEFAULT_FLOW_EDGES_TEXT);

  const [octObstacles, setOctObstacles] = useState<string[]>(DEFAULT_OCTREE_OBSTACLES);
  const [octStart, setOctStart] = useState<[number, number, number]>([0, 0, 0]);
  const [octGoal, setOctGoal] = useState<[number, number, number]>([3, 3, 3]);

  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMult, setSpeedMult] = useState<0.5 | 1 | 2 | 4>(1);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const autoOrbitRef = useRef(false);
  autoOrbitRef.current = autoOrbit;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const camPresetRef = useRef<((preset: 'iso' | 'top' | 'front') => void) | null>(null);
  const capturePngRef = useRef<(() => void) | null>(null);

  const { isRecording, recordSeconds: recSeconds, toggleRecording } = useCanvasRecorder(
    () => canvasElRef.current,
    `synapse-cs3d-${mode}`
  );

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const parsedSortArr = useMemo(() => parseIntArrayText(sortText, 3, 14, 1, 20), [sortText]);
  const parsedBstArr = useMemo(
    () => parseUniqueIntArrayText(bstArrText, [50, 28, 74, 15, 40, 62, 88, 9, 21, 35, 46], 15),
    [bstArrText]
  );
  const parsedGraph = useMemo(() => parseGraphEdgesText(graphEdgeText), [graphEdgeText]);
  const parsedSegArr = useMemo(() => parseIntArrayText(segArrText, 2, 8, 1, 30), [segArrText]);
  const parsedTrieDict = useMemo(() => {
    const words = trieDictText
      .split(/[\s,;]+/)
      .map((s) => s.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''))
      .filter((s) => s.length >= 1 && s.length <= 7);
    return words.length > 0 ? Array.from(new Set(words)).slice(0, 7) : ['CODE', 'CORE', 'DATA', 'NODE', 'NET'];
  }, [trieDictText]);
  const parsedDpItems = useMemo(() => parseDpItemsText(dpItemsText), [dpItemsText]);
  const parsedFlowEdges = useMemo(() => parseFlowEdgesText(flowEdgeText), [flowEdgeText]);

  const steps: StepFrame[] = useMemo(() => {
    switch (mode) {
      case 'sort_3d':
        return sortAlgo === 'mergesort'
          ? buildMergeSortSteps(parsedSortArr)
          : buildQuickSortSteps(parsedSortArr);
      case 'bst_3d':
        return buildBstSteps(parsedBstArr, bstTargetInput);
      case 'graph_3d':
        return buildGraphDijkstraSteps(parsedGraph.nodeCount, parsedGraph.edges, graphStart, graphDirected);
      case 'maze_3d':
        return buildMazeBfsSteps(mazeWalls);
      case 'segtree_3d':
        return buildSegTreeSteps(parsedSegArr, segOp, segQL, segQR, segUpdIdx, segUpdVal);
      case 'trie_3d':
        return buildTrieSteps(parsedTrieDict, trieWord);
      case 'dp_table_3d':
        return buildDpTable3DSteps(parsedDpItems, dpCapacity);
      case 'flow_network_3d':
        return buildMaxFlowSteps(parsedFlowEdges);
      case 'spatial_octree_3d':
        return buildSpatialOctreeSteps(octObstacles, octStart, octGoal);
      case 'stack_queue_3d':
      default:
        return [
          {
            label: sqLabel,
            codeLine: sqKind === 'stack' ? 1 : 3,
            sqItems,
            sqKind,
            sqHighlightIdx: sqKind === 'stack' ? sqItems.length - 1 : 0,
            watchVars: [
              { name: 'cấu trúc', value: sqKind === 'stack' ? 'Stack (LIFO)' : 'Queue (FIFO)', highlight: 'info' },
              { name: 'kích thước', value: String(sqItems.length) },
              {
                name: sqKind === 'stack' ? 'TOP' : 'FRONT',
                value: sqItems.length > 0 ? String(sqKind === 'stack' ? sqItems[sqItems.length - 1] : sqItems[0]) : '∅',
                highlight: 'active'
              },
              { name: 'dữ liệu', value: `[${sqItems.join(', ')}]` }
            ]
          }
        ];
    }
  }, [
    bstTargetInput,
    dpCapacity,
    graphDirected,
    graphStart,
    mazeWalls,
    mode,
    octGoal,
    octObstacles,
    octStart,
    parsedBstArr,
    parsedDpItems,
    parsedFlowEdges,
    parsedGraph,
    parsedSegArr,
    parsedSortArr,
    parsedTrieDict,
    segOp,
    segQL,
    segQR,
    segUpdIdx,
    segUpdVal,
    sortAlgo,
    sqItems,
    sqKind,
    sqLabel,
    trieWord
  ]);

  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentFrame = steps[safeStepIdx] || steps[0];
  const frameRef = useRef<StepFrame>(currentFrame);
  frameRef.current = currentFrame;
  const modeRef = useRef<CS3DSimMode>(mode);
  modeRef.current = mode;
  const stepIdxRef = useRef<number>(safeStepIdx);
  stepIdxRef.current = safeStepIdx;

  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(mode !== 'stack_queue_3d');
  }, [
    mode,
    sortAlgo,
    sortText,
    bstArrText,
    bstTargetInput,
    graphEdgeText,
    graphStart,
    graphDirected,
    mazeWalls,
    segArrText,
    segOp,
    segQL,
    segQR,
    segUpdIdx,
    segUpdVal,
    trieDictText,
    trieWord,
    dpItemsText,
    dpCapacity,
    flowEdgeText,
    octObstacles,
    octStart,
    octGoal
  ]);

  // Step auto-playback timer
  useEffect(() => {
    if (!isPlaying || mode === 'stack_queue_3d' || steps.length <= 1) return;
    const ms = Math.round(760 / speedMult);
    const id = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= steps.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [isPlaying, mode, speedMult, steps.length]);

  useSimFullscreen(isFullscreen, () => setIsFullscreen(false));

  // Three.js WebGL 3D Stage (Upgraded Cyber Matrix PBR & Neon Wireframe Outlines)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && perfMode !== 'smooth',
        powerPreference: 'high-performance'
      });
    } catch {
      return;
    }

    const hostDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : perfMode === 'smooth' ? Math.min(hostDpr, 1.2) : Math.min(hostDpr, 1.6)
    );
    renderer.setSize(container.clientWidth || 760, container.clientHeight || 420);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    canvasElRef.current = renderer.domElement;

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040b18);
    scene.fog = new THREE.FogExp2(0x040b18, 0.018);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || 760) / (container.clientHeight || 420),
      0.1,
      100
    );
    camera.position.set(0, 5.1, 9.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.minDistance = 3.2;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 1.25, 0);
    controls.update();

    // Smooth camera preset damping state (cancelled if user touches OrbitControls)
    let camAnimActive = false;
    const camGoalPos = new THREE.Vector3(0, 5.1, 9.2);
    const camGoalTarget = new THREE.Vector3(0, 1.25, 0);
    const cancelCamAnim = () => {
      camAnimActive = false;
    };
    controls.addEventListener('start', cancelCamAnim);

    // 3-Point Cyber Studio Lighting Rig
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x040b18, 0.95));
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.25);
    keyLight.position.set(6, 11, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -7.5;
      keyLight.shadow.camera.right = 7.5;
      keyLight.shadow.camera.top = 7.5;
      keyLight.shadow.camera.bottom = -7.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 1.1);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0x38bdf8, 1.2, 22);
    accentPoint.position.set(0, 5.8, 0);
    scene.add(accentPoint);

    // Cyber Blueprint Stage Pedestal + Dual Counter-Rotating HUD Rings
    const stageTexture = createCyberStageTexture();
    const stageTopMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: stageTexture,
      roughness: 0.48,
      metalness: 0.35
    });
    const stageSideMat = new THREE.MeshStandardMaterial({
      color: 0x071226,
      roughness: 0.55,
      metalness: 0.65
    });
    const stageDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(8.6, 8.9, 0.14, 64),
      [stageSideMat, stageTopMat, stageSideMat]
    );
    stageDisc.position.y = -0.08;
    stageDisc.receiveShadow = !isSoftwareGl;
    scene.add(stageDisc);

    const stageRimOuter = new THREE.Mesh(
      new THREE.TorusGeometry(8.62, 0.032, 12, 84),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.8,
        roughness: 0.2
      })
    );
    stageRimOuter.rotation.x = Math.PI / 2;
    stageRimOuter.position.y = -0.005;
    scene.add(stageRimOuter);

    const stageRimInner = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.018, 10, 72),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.75,
        roughness: 0.25
      })
    );
    stageRimInner.rotation.x = Math.PI / 2;
    stageRimInner.position.y = 0.004;
    scene.add(stageRimInner);

    const edgeCylGeo = new THREE.CylinderGeometry(0.034, 0.034, 1, 10);
    const arrowConeGeo = new THREE.ConeGeometry(0.11, 0.28, 12);

    // Post-processing (Bloom + SMAA) — bypassed on software WebGL or smooth mode
    let pipeline: PostProcessPipeline | null = null;
    if (!isSoftwareGl && perfMode !== 'smooth') {
      try {
        pipeline = createPostProcessingPipeline(renderer, scene, camera, {
          bloomIntensity: 0.45,
          luminanceThreshold: 0.8,
          enableSmaa: true
        });
        pipeline.setSize(container.clientWidth || 760, container.clientHeight || 420);
      } catch {
        pipeline = null;
      }
    }

    const csParticlePool = new GPUParticlePool(96, 0.055, 0x10b981, 0x22d3ee);
    scene.add(csParticlePool.mesh);

    const csPacketOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.65,
        roughness: 0.15
      })
    );
    csPacketOrb.visible = false;
    scene.add(csPacketOrb);
    const csPacketTrail = new OptimizedTrail(48, 0xfbbf24, 0.9);
    scene.add(csPacketTrail.line);

    type TroikaLbl = ReturnType<typeof createTroikaLabel>;
    const setTroikaLabel = (
      lbl: TroikaLbl | undefined,
      text: string,
      x: number,
      y: number,
      z: number,
      colorHex = 0xf8fafc,
      visible = true
    ) => {
      if (!lbl) return;
      lbl.visible = visible;
      if (!visible) return;
      lbl.position.set(x, y, z);
      if (lbl.userData.lastColor !== colorHex) {
        lbl.color = colorHex;
        lbl.userData.lastColor = colorHex;
      }
      if (lbl.userData.lastText !== text) {
        lbl.text = text;
        lbl.userData.lastText = text;
        lbl.sync();
      }
    };

    // Helper to attach crisp neon wireframe EdgesGeometry onto box meshes
    const makeNeonEdge = (geo: THREE.BufferGeometry, colorHex: number, opacity = 0.65) =>
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity })
      );

    // ---------------------------------------------------------
    // 1. SORTING PILLARS (up to 14 pillars, metallic caps, plinths, neon edges, value & index labels)
    // ---------------------------------------------------------
    const sortGroup = new THREE.Group();
    scene.add(sortGroup);
    const pillarBoxGeo = new THREE.BoxGeometry(0.52, 1, 0.52);
    const pillarEdgeGeo = new THREE.EdgesGeometry(pillarBoxGeo);
    const capGeo = new THREE.BoxGeometry(0.58, 0.08, 0.58);
    const plinthGeo = new THREE.BoxGeometry(0.64, 0.06, 0.64);
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.9,
      roughness: 0.14,
      clearcoat: 0.9
    });
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.28,
      metalness: 0.7,
      roughness: 0.25
    });
    const pillarMats: THREE.MeshPhysicalMaterial[] = [];
    const pillarMeshes: THREE.Mesh[] = [];
    const pillarEdgeMats: THREE.LineBasicMaterial[] = [];
    const pillarCaps: THREE.Mesh[] = [];
    const pillarPlinths: THREE.Mesh[] = [];
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.16,
        metalness: 0.45,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08
      });
      const mesh = new THREE.Mesh(pillarBoxGeo, mat);
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = !isSoftwareGl;
      const eMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.7 });
      const wire = new THREE.LineSegments(pillarEdgeGeo, eMat);
      mesh.add(wire);
      const cap = new THREE.Mesh(capGeo, capMat);
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      sortGroup.add(mesh, cap, plinth);
      pillarMats.push(mat);
      pillarEdgeMats.push(eMat);
      pillarMeshes.push(mesh);
      pillarCaps.push(cap);
      pillarPlinths.push(plinth);
    }
    const sortLabels: TroikaLbl[] = Array.from({ length: 14 }, () => {
      const lbl = createTroikaLabel({ text: '', fontSize: 0.28, color: 0xf8fafc });
      lbl.visible = false;
      sortGroup.add(lbl);
      return lbl;
    });
    const sortIndexLabels: TroikaLbl[] = Array.from({ length: 14 }, () => {
      const lbl = createTroikaLabel({ text: '', fontSize: 0.19, color: 0x64748b });
      lbl.visible = false;
      sortGroup.add(lbl);
      return lbl;
    });

    // ---------------------------------------------------------
    // 2. BST 3D GROUP (up to 18 nodes, equatorial rings + glowing edges + dual halo)
    // ---------------------------------------------------------
    const bstGroup = new THREE.Group();
    scene.add(bstGroup);
    const bstSphereGeo = new THREE.SphereGeometry(0.24, 24, 20);
    const bstEqGeo = new THREE.TorusGeometry(0.27, 0.014, 8, 28);
    const bstNodeMeshes: THREE.Mesh[] = [];
    const bstNodeMats: THREE.MeshPhysicalMaterial[] = [];
    const bstEqMats: THREE.MeshBasicMaterial[] = [];
    const bstEdgeMeshes: THREE.Mesh[] = [];
    const bstEdgeMats: THREE.MeshStandardMaterial[] = [];
    const bstHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.035, 12, 32),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.25 })
    );
    bstHalo.visible = false;
    bstGroup.add(bstHalo);

    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.65,
        clearcoat: 1.0
      });
      const s = new THREE.Mesh(bstSphereGeo, mat);
      s.castShadow = !isSoftwareGl;
      s.visible = false;
      const eqMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 });
      const eq = new THREE.Mesh(bstEqGeo, eqMat);
      eq.rotation.x = Math.PI / 2;
      s.add(eq);
      bstGroup.add(s);
      bstNodeMeshes.push(s);
      bstNodeMats.push(mat);
      bstEqMats.push(eqMat);

      const eMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 });
      const edgeMesh = new THREE.Mesh(edgeCylGeo, eMat);
      edgeMesh.visible = false;
      bstGroup.add(edgeMesh);
      bstEdgeMeshes.push(edgeMesh);
      bstEdgeMats.push(eMat);
    }
    const bstLabels: TroikaLbl[] = Array.from({ length: 18 }, () => {
      const lbl = createTroikaLabel({ text: '', fontSize: 0.24, color: 0xe2e8f0 });
      lbl.visible = false;
      bstGroup.add(lbl);
      return lbl;
    });

    // ---------------------------------------------------------
    // 3. GRAPH 3D GROUP (dynamic pool up to 8 nodes & 18 edges + arrow cones + weight labels)
    // ---------------------------------------------------------
    const graphGroup = new THREE.Group();
    scene.add(graphGroup);
    const graphNodeGeo = new THREE.SphereGeometry(0.32, 24, 20);
    const graphRingGeo = new THREE.TorusGeometry(0.38, 0.018, 8, 30);
    const gNodeMeshes: THREE.Mesh[] = [];
    const gNodeMats: THREE.MeshPhysicalMaterial[] = [];
    const gNodeRings: THREE.Mesh[] = [];
    const gLabels: TroikaLbl[] = [];
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.4,
        roughness: 0.16,
        metalness: 0.72,
        clearcoat: 1.0
      });
      const sp = new THREE.Mesh(graphNodeGeo, mat);
      sp.castShadow = !isSoftwareGl;
      sp.visible = false;
      const ring = new THREE.Mesh(
        graphRingGeo,
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5 })
      );
      ring.rotation.x = Math.PI / 2;
      sp.add(ring);
      graphGroup.add(sp);
      gNodeMeshes.push(sp);
      gNodeMats.push(mat);
      gNodeRings.push(ring);

      const lbl = createTroikaLabel({ text: '', fontSize: 0.24, color: 0xe0f2fe });
      lbl.visible = false;
      graphGroup.add(lbl);
      gLabels.push(lbl);
    }

    const gEdgeMeshes: THREE.Mesh[] = [];
    const gEdgeMats: THREE.MeshStandardMaterial[] = [];
    const gEdgeArrows: THREE.Mesh[] = [];
    const gEdgeLabels: TroikaLbl[] = [];
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.3 });
      const mesh = new THREE.Mesh(edgeCylGeo, mat);
      mesh.visible = false;
      const arrow = new THREE.Mesh(arrowConeGeo, mat);
      arrow.visible = false;
      graphGroup.add(mesh, arrow);
      gEdgeMeshes.push(mesh);
      gEdgeMats.push(mat);
      gEdgeArrows.push(arrow);

      const wLbl = createTroikaLabel({ text: '', fontSize: 0.18, color: 0x94a3b8 });
      wLbl.visible = false;
      graphGroup.add(wLbl);
      gEdgeLabels.push(wLbl);
    }

    // ---------------------------------------------------------
    // 4. MAZE 3D GROUP (dynamic walls/floors + neon wireframe wall trim + Start/Goal rings)
    // ---------------------------------------------------------
    const mazeGroup = new THREE.Group();
    scene.add(mazeGroup);
    const mazeBoxGeo = new THREE.BoxGeometry(0.74, 1, 0.74);
    const mazeEdgeGeo = new THREE.EdgesGeometry(mazeBoxGeo);
    const mazeTiles: THREE.Mesh[][] = [];
    const mazeTileMats: THREE.MeshPhysicalMaterial[][] = [];
    const mazeTileEdges: THREE.LineBasicMaterial[][] = [];
    for (let r = 0; r < 7; r++) {
      const rowM: THREE.Mesh[] = [];
      const rowMat: THREE.MeshPhysicalMaterial[] = [];
      const rowEdge: THREE.LineBasicMaterial[] = [];
      for (let c = 0; c < 7; c++) {
        const mat = new THREE.MeshPhysicalMaterial({
          color: 0x0f172a,
          roughness: 0.28,
          metalness: 0.45,
          clearcoat: 0.75,
          transparent: true,
          opacity: 1
        });
        const box = new THREE.Mesh(mazeBoxGeo, mat);
        box.position.set((c - 3) * 0.84, 0.08, (r - 3) * 0.84);
        box.castShadow = !isSoftwareGl;
        box.receiveShadow = !isSoftwareGl;
        const eMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
        box.add(new THREE.LineSegments(mazeEdgeGeo, eMat));
        mazeGroup.add(box);
        rowM.push(box);
        rowMat.push(mat);
        rowEdge.push(eMat);
      }
      mazeTiles.push(rowM);
      mazeTileMats.push(rowMat);
      mazeTileEdges.push(rowEdge);
    }
    const mazeStartRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.032, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9 })
    );
    mazeStartRing.rotation.x = Math.PI / 2;
    mazeStartRing.position.set(-3 * 0.84, 0.24, -3 * 0.84);
    const mazeGoalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.036, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.0 })
    );
    mazeGoalRing.rotation.x = Math.PI / 2;
    mazeGoalRing.position.set(3 * 0.84, 0.24, 3 * 0.84);
    const mazeStartLbl = createTroikaLabel({
      text: 'START',
      position: [-3 * 0.84, 0.65, -3 * 0.84],
      fontSize: 0.25,
      color: 0x22d3ee
    });
    const mazeGoalLbl = createTroikaLabel({
      text: 'GOAL',
      position: [3 * 0.84, 0.65, 3 * 0.84],
      fontSize: 0.25,
      color: 0xfbbf24
    });
    mazeGroup.add(mazeStartRing, mazeGoalRing, mazeStartLbl, mazeGoalLbl);

    // ---------------------------------------------------------
    // 5. STACK / QUEUE 3D GROUP (with containment bay + TOP/FRONT laser reticle)
    // ---------------------------------------------------------
    const sqGroup = new THREE.Group();
    scene.add(sqGroup);
    const sqSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 4.2, 18),
      new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.15, clearcoat: 0.7 })
    );
    sqSpindle.position.set(0, 2.1, 0);
    const sqRail = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 0.08, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.22, metalness: 0.6, roughness: 0.3 })
    );
    sqRail.position.set(0, 0.04, 0);
    sqRail.add(makeNeonEdge(sqRail.geometry, 0x38bdf8, 0.55));
    const sqLaserRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.025, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.0 })
    );
    sqLaserRing.rotation.x = Math.PI / 2;
    sqGroup.add(sqSpindle, sqRail, sqLaserRing);

    const sqBoxGeo = new THREE.BoxGeometry(1.14, 0.44, 0.76);
    const sqBoxEdgeGeo = new THREE.EdgesGeometry(sqBoxGeo);
    const sqBoxes: THREE.Mesh[] = [];
    const sqMats: THREE.MeshPhysicalMaterial[] = [];
    const sqEdgeMats: THREE.LineBasicMaterial[] = [];
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x10b981,
        roughness: 0.15,
        metalness: 0.55,
        clearcoat: 1.0
      });
      const b = new THREE.Mesh(sqBoxGeo, mat);
      b.castShadow = !isSoftwareGl;
      b.visible = false;
      const eMat = new THREE.LineBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.75 });
      b.add(new THREE.LineSegments(sqBoxEdgeGeo, eMat));
      sqGroup.add(b);
      sqBoxes.push(b);
      sqMats.push(mat);
      sqEdgeMats.push(eMat);
    }
    const sqLabels: TroikaLbl[] = Array.from({ length: 10 }, () => {
      const lbl = createTroikaLabel({ text: '', fontSize: 0.26, color: 0xf8fafc });
      lbl.visible = false;
      sqGroup.add(lbl);
      return lbl;
    });
    const sqPtrLbl = createTroikaLabel({ text: 'TOP', fontSize: 0.22, color: 0xfef08a });
    sqPtrLbl.visible = false;
    sqGroup.add(sqPtrLbl);

    // ---------------------------------------------------------
    // 6. SEGMENT TREE 3D GROUP (15 tree blocks + neon edges + cylinder links)
    // ---------------------------------------------------------
    const segGroup = new THREE.Group();
    scene.add(segGroup);
    const segBoxGeo = new THREE.BoxGeometry(0.68, 0.38, 0.38);
    const segBoxEdgeGeo = new THREE.EdgesGeometry(segBoxGeo);
    const segNodeMeshes: THREE.Mesh[] = [];
    const segNodeMats: THREE.MeshPhysicalMaterial[] = [];
    const segNodeEdges: THREE.LineBasicMaterial[] = [];
    const segEdgeMeshes: THREE.Mesh[] = [];
    const segEdgeMats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 15; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.18,
        metalness: 0.55,
        clearcoat: 0.9
      });
      const box = new THREE.Mesh(segBoxGeo, mat);
      box.castShadow = !isSoftwareGl;
      box.visible = false;
      const eMatLine = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.7 });
      box.add(new THREE.LineSegments(segBoxEdgeGeo, eMatLine));
      segGroup.add(box);
      segNodeMeshes.push(box);
      segNodeMats.push(mat);
      segNodeEdges.push(eMatLine);

      const eMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.35 });
      const em = new THREE.Mesh(edgeCylGeo, eMat);
      em.visible = false;
      segGroup.add(em);
      segEdgeMeshes.push(em);
      segEdgeMats.push(eMat);
    }
    const segLabels: TroikaLbl[] = Array.from({ length: 15 }, () => {
      const lbl = createTroikaLabel({ text: '', fontSize: 0.2, color: 0xe2e8f0 });
      lbl.visible = false;
      segGroup.add(lbl);
      return lbl;
    });

    // ---------------------------------------------------------
    // 7. TRIE 3D GROUP (up to 34 prefix crystal nodes + crown ring)
    // ---------------------------------------------------------
    const trieGroup = new THREE.Group();
    scene.add(trieGroup);
    const trieOctGeo = new THREE.OctahedronGeometry(0.24, 0);
    const trieOctEdgeGeo = new THREE.EdgesGeometry(trieOctGeo);
    const trieRingGeo = new THREE.TorusGeometry(0.32, 0.03, 10, 24);
    const trieNodeMeshes: THREE.Mesh[] = [];
    const trieNodeMats: THREE.MeshPhysicalMaterial[] = [];
    const trieEdgeMeshes: THREE.Mesh[] = [];
    const trieEdgeMats: THREE.MeshStandardMaterial[] = [];
    const trieEndRings: THREE.Mesh[] = [];
    for (let i = 0; i < 34; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.16,
        metalness: 0.65,
        clearcoat: 1.0
      });
      const sp = new THREE.Mesh(trieOctGeo, mat);
      sp.castShadow = !isSoftwareGl;
      sp.visible = false;
      sp.add(
        new THREE.LineSegments(
          trieOctEdgeGeo,
          new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65 })
        )
      );
      trieGroup.add(sp);
      trieNodeMeshes.push(sp);
      trieNodeMats.push(mat);

      const ring = new THREE.Mesh(
        trieRingGeo,
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.visible = false;
      trieGroup.add(ring);
      trieEndRings.push(ring);

      const eMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.3 });
      const em = new THREE.Mesh(edgeCylGeo, eMat);
      em.visible = false;
      trieGroup.add(em);
      trieEdgeMeshes.push(em);
      trieEdgeMats.push(eMat);
    }
    const trieLabels: TroikaLbl[] = Array.from({ length: 34 }, () => {
      const lbl = createTroikaLabel({ text: '', fontSize: 0.22, color: 0xf8fafc });
      lbl.visible = false;
      trieGroup.add(lbl);
      return lbl;
    });

    // ---------------------------------------------------------
    // 8. DP TABLE 3D ELEVATION GRID (up to 6 x 10 = 60 blocks with neon outlines)
    // ---------------------------------------------------------
    const dpGroup = new THREE.Group();
    scene.add(dpGroup);
    const dpBoxGeo = new THREE.BoxGeometry(0.58, 1, 0.58);
    const dpBoxEdgeGeo = new THREE.EdgesGeometry(dpBoxGeo);
    const dpCells: THREE.Mesh[][] = [];
    const dpMats: THREE.MeshPhysicalMaterial[][] = [];
    const dpEdges: THREE.LineBasicMaterial[][] = [];
    for (let i = 0; i < 6; i++) {
      const rowM: THREE.Mesh[] = [];
      const rowMat: THREE.MeshPhysicalMaterial[] = [];
      const rowEdge: THREE.LineBasicMaterial[] = [];
      for (let w = 0; w < 10; w++) {
        const mat = new THREE.MeshPhysicalMaterial({
          color: 0x1e293b,
          roughness: 0.16,
          metalness: 0.55,
          clearcoat: 1.0
        });
        const box = new THREE.Mesh(dpBoxGeo, mat);
        box.castShadow = !isSoftwareGl;
        box.receiveShadow = !isSoftwareGl;
        box.visible = false;
        const eMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
        box.add(new THREE.LineSegments(dpBoxEdgeGeo, eMat));
        dpGroup.add(box);
        rowM.push(box);
        rowMat.push(mat);
        rowEdge.push(eMat);
      }
      dpCells.push(rowM);
      dpMats.push(rowMat);
      dpEdges.push(rowEdge);
    }
    const dpFocusLbl = createTroikaLabel({ text: '', fontSize: 0.27, color: 0xfef08a });
    dpFocusLbl.visible = false;
    dpGroup.add(dpFocusLbl);

    // ---------------------------------------------------------
    // 9. FLOW NETWORK 3D (6 nodes + up to 14 dual-layer pipes + directional cones)
    // ---------------------------------------------------------
    const flowGroup = new THREE.Group();
    scene.add(flowGroup);
    const flowNodeGeo = new THREE.SphereGeometry(0.36, 24, 20);
    const flowNodeMeshes: THREE.Mesh[] = [];
    const flowNodeMats: THREE.MeshPhysicalMaterial[] = [];
    FLOW_NODES_3D.forEach(([x, y, z], idx) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: idx === 0 ? 0x0ea5e9 : idx === 5 ? 0xf59e0b : 0x64748b,
        emissive: idx === 0 ? 0x0284c7 : idx === 5 ? 0xd97706 : 0x1e293b,
        emissiveIntensity: 0.45,
        roughness: 0.15,
        metalness: 0.72,
        clearcoat: 1.0
      });
      const sp = new THREE.Mesh(flowNodeGeo, mat);
      sp.position.set(x, y, z);
      sp.castShadow = !isSoftwareGl;
      flowGroup.add(sp);
      flowNodeMeshes.push(sp);
      flowNodeMats.push(mat);
    });
    const flowCoreCylGeo = new THREE.CylinderGeometry(0.09, 0.09, 1, 12);
    const flowOuterCylGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 14);
    const flowPipes: {
      outer: THREE.Mesh;
      core: THREE.Mesh;
      arrow: THREE.Mesh;
      coreMat: THREE.MeshStandardMaterial;
      outerMat: THREE.MeshPhysicalMaterial;
      lbl: TroikaLbl;
    }[] = [];
    for (let i = 0; i < 14; i++) {
      const outerMat = new THREE.MeshPhysicalMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        clearcoat: 1.0,
        depthWrite: false
      });
      const outer = new THREE.Mesh(flowOuterCylGeo, outerMat);
      outer.visible = false;

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.65,
        roughness: 0.25
      });
      const core = new THREE.Mesh(flowCoreCylGeo, coreMat);
      core.visible = false;

      const arrow = new THREE.Mesh(arrowConeGeo, coreMat);
      arrow.visible = false;

      const lbl = createTroikaLabel({ text: '', fontSize: 0.19, color: 0xa7f3d0 });
      lbl.visible = false;

      flowGroup.add(outer, core, arrow, lbl);
      flowPipes.push({ outer, core, arrow, coreMat, outerMat, lbl });
    }
    const flowNodeLabels: TroikaLbl[] = FLOW_NODES_3D.map(([x, y, z], idx) => {
      const txt = idx === 0 ? 'S' : idx === 5 ? 'T' : `N${idx}`;
      const lbl = createTroikaLabel({
        text: txt,
        position: [x, y + 0.58, z],
        fontSize: 0.26,
        color: idx === 0 ? 0x38bdf8 : idx === 5 ? 0xfbbf24 : 0xe2e8f0
      });
      lbl.userData.lastText = txt;
      flowGroup.add(lbl);
      return lbl;
    });

    // ---------------------------------------------------------
    // 10. SPATIAL OCTREE A* 3D VOXEL LATTICE (4x4x4 with dynamic obstacles + start/goal halos)
    // ---------------------------------------------------------
    const octGroup = new THREE.Group();
    scene.add(octGroup);
    const octFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(3.8, 3.8, 3.8)),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 })
    );
    octFrame.position.set(0, 2.0, 0);
    octGroup.add(octFrame);

    const octBoxGeo = new THREE.BoxGeometry(0.56, 0.56, 0.56);
    const octBoxEdgeGeo = new THREE.EdgesGeometry(octBoxGeo);
    const octVoxels: Map<
      string,
      { mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; edgeMat: THREE.LineBasicMaterial }
    > = new Map();
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 4; y++) {
        for (let z = 0; z < 4; z++) {
          const k = `${x},${y},${z}`;
          const mat = new THREE.MeshPhysicalMaterial({
            color: 0x0f172a,
            transparent: true,
            opacity: 0.1,
            roughness: 0.16,
            metalness: 0.25,
            clearcoat: 0.85
          });
          const mesh = new THREE.Mesh(octBoxGeo, mat);
          mesh.position.set((x - 1.5) * 0.9, 0.65 + y * 0.9, (z - 1.5) * 0.9);
          const edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.2 });
          mesh.add(new THREE.LineSegments(octBoxEdgeGeo, edgeMat));
          octGroup.add(mesh);
          octVoxels.set(k, { mesh, mat, edgeMat });
        }
      }
    }
    const octStartHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.028, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.95 })
    );
    const octGoalHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.028, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.0 })
    );
    const octStartLbl = createTroikaLabel({ text: 'S', fontSize: 0.22, color: 0x22d3ee });
    const octGoalLbl = createTroikaLabel({ text: 'G', fontSize: 0.22, color: 0xfbbf24 });
    octGroup.add(octStartHalo, octGoalHalo, octStartLbl, octGoalLbl);

    resetCamRef.current = () => {
      camGoalPos.set(0, 5.1, 9.2);
      camGoalTarget.set(0, 1.25, 0);
      if (isSoftwareGl) {
        camera.position.copy(camGoalPos);
        controls.target.copy(camGoalTarget);
        controls.update();
      } else {
        camAnimActive = true;
      }
    };

    camPresetRef.current = (preset) => {
      if (preset === 'iso') {
        camGoalPos.set(5.6, 5.4, 7.9);
      } else if (preset === 'top') {
        camGoalPos.set(0.01, 10.8, 0.01);
      } else {
        camGoalPos.set(0, 3.1, 10.0);
      }
      camGoalTarget.set(0, 1.25, 0);
      if (isSoftwareGl) {
        camera.position.copy(camGoalPos);
        controls.target.copy(camGoalTarget);
        controls.update();
      } else {
        camAnimActive = true;
      }
    };

    capturePngRef.current = () => {
      updateBillboardLabels(scene, camera);
      if (pipeline) pipeline.render(0);
      else renderer.render(scene, camera);
      captureCanvasPng(renderer.domElement, `synapse-cs3d-${modeRef.current}-${Date.now()}.png`);
    };

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 760;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      pipeline?.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    let alive = true;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        rafId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (!alive) return;
        const s = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (s === gl.UNSIGNALED) rafId = window.setTimeout(poll, 5);
        else {
          gl.deleteSync(sync);
          rafId = window.setTimeout(cb, 80);
        }
      };
      rafId = window.setTimeout(poll, 5);
    }

    let lastStepSig = '';
    let lastTrailMode: CS3DSimMode | '' = '';

    const tick = () => {
      if (!alive) return;
      if (typeof document !== 'undefined' && document.hidden) {
        clock.getDelta();
        if (isSoftwareGl) afterDraw(tick);
        else rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.05, clock.getDelta());
      const tNow = clock.elapsedTime;
      const m = modeRef.current;
      const f = frameRef.current;
      const stepSig = `${m}|${stepIdxRef.current}|${f.label}`;
      const stepChanged = stepSig !== lastStepSig;
      if (stepChanged) lastStepSig = stepSig;

      // Subtle counter-rotating cyber floor rings
      stageRimOuter.rotation.z = tNow * 0.08;
      stageRimInner.rotation.z = -tNow * 0.14;

      if (camAnimActive) {
        const k = 1 - Math.exp(-8 * dt);
        camera.position.lerp(camGoalPos, k);
        controls.target.lerp(camGoalTarget, k);
        if (camera.position.distanceToSquared(camGoalPos) < 0.0004) {
          camera.position.copy(camGoalPos);
          controls.target.copy(camGoalTarget);
          camAnimActive = false;
        }
      }

      if (m !== lastTrailMode) {
        csPacketTrail.clear();
        csPacketOrb.visible = false;
        lastTrailMode = m;
      }

      sortGroup.visible = m === 'sort_3d';
      bstGroup.visible = m === 'bst_3d';
      graphGroup.visible = m === 'graph_3d';
      mazeGroup.visible = m === 'maze_3d';
      sqGroup.visible = m === 'stack_queue_3d';
      segGroup.visible = m === 'segtree_3d';
      trieGroup.visible = m === 'trie_3d';
      dpGroup.visible = m === 'dp_table_3d';
      flowGroup.visible = m === 'flow_network_3d';
      octGroup.visible = m === 'spatial_octree_3d';

      let packetShown = false;

      if (m === 'sort_3d' && f.arr) {
        const arr = f.arr;
        const maxV = Math.max(1, ...arr);
        const sortedSet = new Set(f.sortedIdx || []);
        const [ci, cj] = f.compareIdx || [-1, -1];
        const spacing = arr.length > 10 ? 0.68 : 0.78;
        for (let i = 0; i < pillarMeshes.length; i++) {
          const mesh = pillarMeshes[i];
          const cap = pillarCaps[i];
          const plinth = pillarPlinths[i];
          const mat = pillarMats[i];
          const eMat = pillarEdgeMats[i];
          if (i >= arr.length) {
            mesh.visible = false;
            cap.visible = false;
            plinth.visible = false;
            setTroikaLabel(sortLabels[i], '', 0, 0, 0, 0xf8fafc, false);
            setTroikaLabel(sortIndexLabels[i], '', 0, 0, 0, 0x64748b, false);
            continue;
          }
          mesh.visible = true;
          cap.visible = true;
          plinth.visible = true;
          const h = Math.max(0.36, (arr[i] / maxV) * 3.25);
          const tx = (i - (arr.length - 1) / 2) * spacing;
          mesh.scale.y = THREE.MathUtils.damp(mesh.scale.y, h, 14, dt);
          mesh.position.x = THREE.MathUtils.damp(mesh.position.x, tx, 14, dt);
          const swapDist = Math.abs(tx - mesh.position.x);
          const targetZ =
            swapDist > 0.04 ? Math.sin(Math.min(1, swapDist / 0.85) * Math.PI) * 0.52 * (i % 2 === 0 ? 1 : -1) : 0;
          mesh.position.z = THREE.MathUtils.damp(mesh.position.z, targetZ, 14, dt);
          mesh.position.y = mesh.scale.y * 0.5 + 0.04;
          cap.position.set(mesh.position.x, mesh.scale.y + 0.08, mesh.position.z);
          plinth.position.set(mesh.position.x, 0.03, mesh.position.z);

          let lblColor = 0xe2e8f0;
          if (f.pivotIdx === i) {
            mat.color.setHex(0xf59e0b);
            mat.emissive.setHex(0xd97706);
            mat.emissiveIntensity = 0.78;
            eMat.color.setHex(0xfef08a);
            lblColor = 0xfef08a;
          } else if (i === ci || i === cj) {
            mat.color.setHex(0xf43f5e);
            mat.emissive.setHex(0xe11d48);
            mat.emissiveIntensity = 0.88;
            eMat.color.setHex(0xfda4af);
            lblColor = 0xfda4af;
            if (stepChanged) {
              for (let s = 0; s < 3; s++) {
                csParticlePool.spawn(
                  mesh.position.x,
                  mesh.scale.y + 0.18,
                  mesh.position.z,
                  (Math.random() - 0.5) * 1.4,
                  0.9 + Math.random() * 1.1,
                  (Math.random() - 0.5) * 1.4,
                  0.65,
                  0.9,
                  0xf43f5e
                );
              }
            }
          } else if (sortedSet.has(i)) {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x059669);
            mat.emissiveIntensity = 0.48;
            eMat.color.setHex(0x6ee7b7);
            lblColor = 0x6ee7b7;
          } else {
            mat.color.setHex(0x38bdf8);
            mat.emissive.setHex(0x0284c7);
            mat.emissiveIntensity = 0.22;
            eMat.color.setHex(0x7dd3fc);
          }
          setTroikaLabel(sortLabels[i], String(arr[i]), mesh.position.x, mesh.scale.y + 0.36, mesh.position.z, lblColor, true);
          setTroikaLabel(sortIndexLabels[i], `[${i}]`, mesh.position.x, 0.22, mesh.position.z + 0.54, 0x94a3b8, true);
        }
      } else if (m === 'bst_3d' && f.bstNodes) {
        const activeSet = new Set(f.bstActive || []);
        bstGroup.rotation.y = Math.sin(tNow * 0.35) * 0.1;
        bstHalo.visible = false;
        for (let i = 0; i < bstNodeMeshes.length; i++) {
          const bn = f.bstNodes[i];
          const sp = bstNodeMeshes[i];
          const mat = bstNodeMats[i];
          const eqMat = bstEqMats[i];
          const edge = bstEdgeMeshes[i];
          const eMat = bstEdgeMats[i];
          if (!sp) continue;
          if (!bn) {
            sp.visible = false;
            edge.visible = false;
            setTroikaLabel(bstLabels[i], '', 0, 0, 0, 0xe2e8f0, false);
            continue;
          }
          sp.visible = true;
          sp.position.set(bn.x, bn.y, bn.z);
          let lblCol = 0xe2e8f0;
          if (f.bstFound === i) {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x10b981);
            mat.emissiveIntensity = 1.35;
            eqMat.color.setHex(0x6ee7b7);
            bstHalo.visible = true;
            bstHalo.position.set(bn.x, bn.y, bn.z);
            bstHalo.rotation.x = tNow * 1.6;
            bstHalo.rotation.y = tNow * 1.1;
            lblCol = 0x6ee7b7;
            if (stepChanged) {
              for (let s = 0; s < 8; s++) {
                csParticlePool.spawn(
                  bn.x,
                  bn.y,
                  bn.z,
                  (Math.random() - 0.5) * 2.2,
                  (Math.random() - 0.2) * 2.0,
                  (Math.random() - 0.5) * 2.2,
                  0.85,
                  1.0,
                  0x10b981
                );
              }
            }
          } else if (activeSet.has(i)) {
            mat.color.setHex(0xfbbf24);
            mat.emissive.setHex(0xf59e0b);
            mat.emissiveIntensity = 0.95;
            eqMat.color.setHex(0xfef08a);
            lblCol = 0xfef08a;
            if (stepChanged) {
              csParticlePool.spawn(bn.x, bn.y + 0.1, bn.z, (Math.random() - 0.5) * 1.1, 0.8, (Math.random() - 0.5) * 1.1, 0.65, 0.85, 0xfbbf24);
            }
          } else {
            mat.color.setHex(0x38bdf8);
            mat.emissive.setHex(0x0284c7);
            mat.emissiveIntensity = 0.28;
            eqMat.color.setHex(0x7dd3fc);
          }
          setTroikaLabel(bstLabels[i], String(bn.val), bn.x, bn.y + 0.42, bn.z, lblCol, true);

          if (bn.parentIdx >= 0 && f.bstNodes[bn.parentIdx]) {
            const p = f.bstNodes[bn.parentIdx];
            edge.visible = true;
            const hot = activeSet.has(i) && activeSet.has(bn.parentIdx);
            alignCylinderEdge(edge, p.x, p.y, p.z, bn.x, bn.y, bn.z, hot ? 1.4 : 0.85);
            eMat.color.setHex(hot ? 0xfbbf24 : 0x334155);
            eMat.emissive.setHex(hot ? 0xd97706 : 0x000000);
            eMat.emissiveIntensity = hot ? 0.65 : 0;
          } else {
            edge.visible = false;
          }
        }
      } else if (m === 'graph_3d' && f.graphPositions && f.graphEdges) {
        const positions = f.graphPositions;
        const edges = f.graphEdges;
        const directed = Boolean(f.graphDirected);
        const vis = f.graphVisited || [];
        const dists = f.graphDist || [];

        for (let i = 0; i < gNodeMeshes.length; i++) {
          const sp = gNodeMeshes[i];
          const mat = gNodeMats[i];
          const ring = gNodeRings[i];
          if (i >= positions.length) {
            sp.visible = false;
            setTroikaLabel(gLabels[i], '', 0, 0, 0, 0xe0f2fe, false);
            continue;
          }
          sp.visible = true;
          const [nx, ny, nz] = positions[i];
          sp.position.set(nx, ny, nz);
          ring.rotation.z = tNow * 1.1 + i;
          const d = dists[i];
          const dStr = d === undefined || d >= 999 || !Number.isFinite(d) ? '∞' : String(d);
          let lblCol = 0xe0f2fe;
          if (f.graphCurrent === i) {
            mat.color.setHex(0xf59e0b);
            mat.emissive.setHex(0xf59e0b);
            mat.emissiveIntensity = 1.25;
            sp.scale.setScalar(1.18 + Math.sin(tNow * 5) * 0.06);
            lblCol = 0xfef08a;
            if (stepChanged) {
              for (let s = 0; s < 5; s++) {
                csParticlePool.spawn(nx, ny + 0.15, nz, (Math.random() - 0.5) * 1.6, 0.7 + Math.random(), (Math.random() - 0.5) * 1.6, 0.75, 0.95, 0xfbbf24);
              }
            }
          } else if (vis[i]) {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x059669);
            mat.emissiveIntensity = 0.72;
            sp.scale.setScalar(1);
            lblCol = 0x6ee7b7;
          } else {
            mat.color.setHex(0x38bdf8);
            mat.emissive.setHex(0x0284c7);
            mat.emissiveIntensity = 0.28;
            sp.scale.setScalar(0.95);
          }
          setTroikaLabel(gLabels[i], `V${i}: ${dStr}`, nx, ny + 0.56, nz, lblCol, true);
        }

        for (let i = 0; i < gEdgeMeshes.length; i++) {
          const mesh = gEdgeMeshes[i];
          const mat = gEdgeMats[i];
          const arrow = gEdgeArrows[i];
          const wLbl = gEdgeLabels[i];
          const ed = edges[i];
          if (!ed || !positions[ed[0]] || !positions[ed[1]]) {
            mesh.visible = false;
            arrow.visible = false;
            setTroikaLabel(wLbl, '', 0, 0, 0, 0x94a3b8, false);
            continue;
          }
          const [u, v, w] = ed;
          mesh.visible = true;
          const act = f.graphActiveEdge;
          const isAct = act && (directed ? act[0] === u && act[1] === v : (act[0] === u && act[1] === v) || (act[0] === v && act[1] === u));
          const bothVis = vis[u] && vis[v];
          mat.color.setHex(isAct ? 0xfbbf24 : bothVis ? 0x10b981 : 0x475569);
          mat.emissive.setHex(isAct ? 0xf59e0b : bothVis ? 0x059669 : 0x000000);
          mat.emissiveIntensity = isAct ? 0.95 : bothVis ? 0.42 : 0;
          const [ax, ay, az] = positions[u];
          const [bx, by, bz] = positions[v];
          alignCylinderEdge(mesh, ax, ay, az, bx, by, bz, isAct ? 1.7 : bothVis ? 1.3 : 0.9);
          if (directed) {
            alignArrowCone(arrow, ax, ay, az, bx, by, bz, 0.44);
          } else {
            arrow.visible = false;
          }
          setTroikaLabel(
            wLbl,
            String(w),
            (ax + bx) * 0.5,
            (ay + by) * 0.5 + 0.2,
            (az + bz) * 0.5,
            isAct ? 0xfef08a : 0x94a3b8,
            true
          );
        }

        if (f.graphActiveEdge) {
          const [u, v] = f.graphActiveEdge;
          const a = positions[u];
          const b = positions[v];
          if (a && b) {
            const p = (tNow * 1.45) % 1;
            const px = THREE.MathUtils.lerp(a[0], b[0], p);
            const py = THREE.MathUtils.lerp(a[1], b[1], p);
            const pz = THREE.MathUtils.lerp(a[2], b[2], p);
            csPacketOrb.visible = true;
            csPacketOrb.position.set(px, py, pz);
            if (p < 0.06) csPacketTrail.clear();
            csPacketTrail.pushAndRender(px, py, pz, camera, 0.01, 30);
            packetShown = true;
          }
        }
      } else if (m === 'maze_3d') {
        const walls = f.mazeWalls || DEFAULT_MAZE_WALLS;
        const vis = f.mazeVisited || [];
        const frontSet = new Set((f.mazeFrontier || []).map(([r, c]) => `${r},${c}`));
        const pathSet = new Set((f.mazePath || []).map(([r, c]) => `${r},${c}`));
        mazeStartRing.rotation.z = tNow * 1.2;
        mazeGoalRing.rotation.z = -tNow * 1.5;

        for (let r = 0; r < 7; r++) {
          for (let c = 0; c < 7; c++) {
            const tile = mazeTiles[r][c];
            const mat = mazeTileMats[r][c];
            const eMat = mazeTileEdges[r][c];
            const isWall = walls[r]?.[c] === 1;
            const keyStr = `${r},${c}`;
            if (isWall) {
              mat.color.setHex(0x1e293b);
              mat.emissive.setHex(0x0284c7);
              mat.emissiveIntensity = 0.22;
              mat.opacity = 0.88;
              eMat.color.setHex(0x38bdf8);
              eMat.opacity = 0.72;
              tile.scale.y = THREE.MathUtils.damp(tile.scale.y, 0.92, 12, dt);
              tile.position.y = tile.scale.y * 0.5;
            } else if (pathSet.has(keyStr)) {
              mat.color.setHex(0xfbbf24);
              mat.emissive.setHex(0xf59e0b);
              mat.emissiveIntensity = 1.05;
              mat.opacity = 1;
              eMat.color.setHex(0xfef08a);
              eMat.opacity = 0.95;
              tile.scale.y = THREE.MathUtils.damp(tile.scale.y, 0.3, 12, dt);
              tile.position.y = tile.scale.y * 0.5;
            } else if (frontSet.has(keyStr)) {
              mat.color.setHex(0x22d3ee);
              mat.emissive.setHex(0x06b6d4);
              mat.emissiveIntensity = 0.85;
              mat.opacity = 1;
              eMat.color.setHex(0xa5f3fc);
              eMat.opacity = 0.9;
              tile.scale.y = THREE.MathUtils.damp(tile.scale.y, 0.24, 12, dt);
              tile.position.y = tile.scale.y * 0.5;
              if (stepChanged) {
                csParticlePool.spawn(tile.position.x, 0.35, tile.position.z, (Math.random() - 0.5) * 0.9, 1.1, (Math.random() - 0.5) * 0.9, 0.55, 0.8, 0x22d3ee);
              }
            } else if (vis[r]?.[c]) {
              mat.color.setHex(0x10b981);
              mat.emissive.setHex(0x059669);
              mat.emissiveIntensity = 0.4;
              mat.opacity = 1;
              eMat.color.setHex(0x6ee7b7);
              eMat.opacity = 0.6;
              tile.scale.y = THREE.MathUtils.damp(tile.scale.y, 0.16, 12, dt);
              tile.position.y = tile.scale.y * 0.5;
            } else {
              mat.color.setHex(0x0b1526);
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
              mat.opacity = 1;
              eMat.color.setHex(0x1e3a5f);
              eMat.opacity = 0.4;
              tile.scale.y = THREE.MathUtils.damp(tile.scale.y, 0.12, 12, dt);
              tile.position.y = tile.scale.y * 0.5;
            }
          }
        }

        if (f.mazePath && f.mazePath.length >= 2) {
          const segCount = f.mazePath.length - 1;
          const cycle = (tNow * 2.1) % segCount;
          const idx = Math.min(segCount - 1, Math.floor(cycle));
          const frac = cycle - idx;
          const [r0, c0] = f.mazePath[idx];
          const [r1, c1] = f.mazePath[idx + 1];
          const px = THREE.MathUtils.lerp((c0 - 3) * 0.84, (c1 - 3) * 0.84, frac);
          const pz = THREE.MathUtils.lerp((r0 - 3) * 0.84, (r1 - 3) * 0.84, frac);
          csPacketOrb.visible = true;
          csPacketOrb.position.set(px, 0.42, pz);
          if (cycle < 0.08) csPacketTrail.clear();
          csPacketTrail.pushAndRender(px, 0.42, pz, camera, 0.01, 40);
          packetShown = true;
        }
      } else if (m === 'stack_queue_3d' && f.sqItems) {
        const isStack = f.sqKind === 'stack';
        sqSpindle.visible = isStack;
        sqRail.visible = !isStack;
        let hotPos: [number, number, number] | null = null;
        sqBoxes.forEach((b, i) => {
          const mat = sqMats[i];
          const eMat = sqEdgeMats[i];
          if (i >= f.sqItems!.length) {
            b.visible = false;
            setTroikaLabel(sqLabels[i], '', 0, 0, 0, 0xf8fafc, false);
            return;
          }
          b.visible = true;
          const isHot = i === f.sqHighlightIdx;
          const tx = isStack ? 0 : (i - (f.sqItems!.length - 1) / 2) * 1.32;
          const hoverY = isHot ? Math.sin(tNow * 3.8) * 0.08 : 0;
          const ty = (isStack ? 0.35 + i * 0.55 : 0.45) + hoverY;
          b.position.x = THREE.MathUtils.damp(b.position.x, tx, 12, dt);
          b.position.y = THREE.MathUtils.damp(b.position.y, ty, 12, dt);
          b.scale.setScalar(isHot ? 1.07 + Math.sin(tNow * 4.5) * 0.04 : 1.0);
          mat.color.setHex(isHot ? 0xfbbf24 : isStack ? 0x10b981 : 0x38bdf8);
          mat.emissive.setHex(isHot ? 0xd97706 : 0x0f172a);
          mat.emissiveIntensity = isHot ? 0.8 + Math.sin(tNow * 4.5) * 0.15 : 0.18;
          eMat.color.setHex(isHot ? 0xfef08a : isStack ? 0x6ee7b7 : 0x7dd3fc);
          if (isHot) {
            hotPos = [b.position.x, b.position.y, 0];
          }
          setTroikaLabel(sqLabels[i], String(f.sqItems![i]), b.position.x, b.position.y, 0.52, isHot ? 0xfef08a : 0xf8fafc, true);
        });
        if (hotPos) {
          sqLaserRing.visible = true;
          sqLaserRing.position.set(hotPos[0], hotPos[1] + 0.32, 0);
          sqLaserRing.rotation.z = tNow * 1.8;
          setTroikaLabel(sqPtrLbl, isStack ? 'TOP' : 'FRONT', hotPos[0], hotPos[1] + 0.68, 0, 0xfef08a, true);
        } else {
          sqLaserRing.visible = false;
          setTroikaLabel(sqPtrLbl, '', 0, 0, 0, 0xfef08a, false);
        }
      } else if (m === 'segtree_3d' && f.segNodes) {
        for (let i = 0; i < segNodeMeshes.length; i++) {
          const box = segNodeMeshes[i];
          const mat = segNodeMats[i];
          const eLine = segNodeEdges[i];
          const edge = segEdgeMeshes[i];
          const eMat = segEdgeMats[i];
          const nd = f.segNodes[i];
          if (!nd) {
            box.visible = false;
            edge.visible = false;
            setTroikaLabel(segLabels[i], '', 0, 0, 0, 0xe2e8f0, false);
            continue;
          }
          box.visible = true;
          const hoverSeg = nd.status === 'cover' || nd.status === 'split' ? Math.sin(tNow * 3.4 + i * 0.6) * 0.05 : 0;
          box.position.set(nd.x, nd.y + hoverSeg, nd.z);
          let lblCol = 0xe2e8f0;
          if (nd.status === 'cover') {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x059669);
            mat.emissiveIntensity = 0.95 + Math.sin(tNow * 4 + i) * 0.18;
            eLine.color.setHex(0x6ee7b7);
            box.scale.setScalar(1.12 + Math.sin(tNow * 3.5 + i) * 0.04);
            lblCol = 0x6ee7b7;
            if (stepChanged) {
              csParticlePool.spawn(nd.x, nd.y + 0.15, nd.z, (Math.random() - 0.5) * 1.0, 0.9, (Math.random() - 0.5) * 1.0, 0.6, 0.85, 0x10b981);
            }
          } else if (nd.status === 'split') {
            mat.color.setHex(0xfbbf24);
            mat.emissive.setHex(0xd97706);
            mat.emissiveIntensity = 0.78 + Math.sin(tNow * 3.5 + i) * 0.15;
            eLine.color.setHex(0xfef08a);
            box.scale.setScalar(1.06 + Math.sin(tNow * 3 + i) * 0.03);
            lblCol = 0xfef08a;
          } else if (nd.status === 'skip') {
            mat.color.setHex(0xf43f5e);
            mat.emissive.setHex(0x9f1239);
            mat.emissiveIntensity = 0.5;
            eLine.color.setHex(0xfda4af);
            box.scale.setScalar(0.92);
            lblCol = 0xfda4af;
          } else {
            mat.color.setHex(0x38bdf8);
            mat.emissive.setHex(0x0284c7);
            mat.emissiveIntensity = 0.25;
            eLine.color.setHex(0x7dd3fc);
            box.scale.setScalar(1.0);
          }
          setTroikaLabel(segLabels[i], `[${nd.l},${nd.r}]=${nd.val}`, nd.x, nd.y + 0.36, nd.z + 0.1, lblCol, true);

          if (nd.parentIdx >= 0 && f.segNodes[nd.parentIdx]) {
            const p = f.segNodes[nd.parentIdx];
            edge.visible = true;
            const lit = nd.status === 'cover' || nd.status === 'split';
            alignCylinderEdge(edge, p.x, p.y, p.z, nd.x, nd.y, nd.z, lit ? 1.25 : 0.75);
            eMat.color.setHex(nd.status === 'cover' ? 0x10b981 : nd.status === 'split' ? 0xfbbf24 : 0x334155);
          } else {
            edge.visible = false;
          }
        }
      } else if (m === 'trie_3d' && f.trieNodes) {
        const activeSet = new Set(f.trieActivePath || []);
        trieGroup.rotation.y = Math.sin(tNow * 0.3) * 0.12;
        for (let i = 0; i < trieNodeMeshes.length; i++) {
          const sp = trieNodeMeshes[i];
          const mat = trieNodeMats[i];
          const ring = trieEndRings[i];
          const edge = trieEdgeMeshes[i];
          const eMat = trieEdgeMats[i];
          const nd = f.trieNodes[i];
          if (!nd) {
            sp.visible = false;
            ring.visible = false;
            edge.visible = false;
            setTroikaLabel(trieLabels[i], '', 0, 0, 0, 0xf8fafc, false);
            continue;
          }
          sp.visible = true;
          sp.position.set(nd.x, nd.y, nd.z);
          sp.rotation.y = tNow * 0.8 + i * 0.2;
          ring.visible = nd.isEnd;
          ring.position.set(nd.x, nd.y, nd.z);
          let lblCol = 0xe2e8f0;
          if (f.trieFoundIdx === i) {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x10b981);
            mat.emissiveIntensity = 1.3;
            lblCol = 0x6ee7b7;
            if (stepChanged) {
              for (let s = 0; s < 6; s++) {
                csParticlePool.spawn(nd.x, nd.y, nd.z, (Math.random() - 0.5) * 1.8, (Math.random() - 0.2) * 1.8, (Math.random() - 0.5) * 1.8, 0.8, 0.9, 0x10b981);
              }
            }
          } else if (activeSet.has(i)) {
            mat.color.setHex(0xfbbf24);
            mat.emissive.setHex(0xf59e0b);
            mat.emissiveIntensity = 0.9;
            lblCol = 0xfef08a;
          } else {
            mat.color.setHex(0x38bdf8);
            mat.emissive.setHex(0x0284c7);
            mat.emissiveIntensity = 0.25;
          }
          const chTxt = nd.char === '*' ? 'ROOT' : nd.char;
          setTroikaLabel(trieLabels[i], chTxt, nd.x, nd.y + 0.4, nd.z, lblCol, true);

          if (nd.parentIdx >= 0 && f.trieNodes[nd.parentIdx]) {
            const p = f.trieNodes[nd.parentIdx];
            edge.visible = true;
            const hot = activeSet.has(i) && activeSet.has(nd.parentIdx);
            alignCylinderEdge(edge, p.x, p.y, p.z, nd.x, nd.y, nd.z, hot ? 1.35 : 0.75);
            eMat.color.setHex(hot ? 0xfbbf24 : 0x334155);
          } else {
            edge.visible = false;
          }
        }
      } else if (m === 'dp_table_3d' && f.dpGrid) {
        const rows = f.dpRows ?? f.dpGrid.length;
        const cols = f.dpCols ?? (f.dpGrid[0]?.length || 8);
        const depSet = new Set((f.dpDeps || []).map(([r, c]) => `${r},${c}`));
        const traceSet = new Set((f.dpTrace || []).map(([r, c]) => `${r},${c}`));
        let focusFound = false;
        for (let i = 0; i < dpCells.length; i++) {
          for (let w = 0; w < dpCells[i].length; w++) {
            const cell = dpCells[i][w];
            const mat = dpMats[i][w];
            const eMat = dpEdges[i][w];
            if (i >= rows || w >= cols) {
              cell.visible = false;
              continue;
            }
            cell.visible = true;
            cell.position.x = (w - (cols - 1) / 2) * 0.74;
            cell.position.z = (i - (rows - 1) / 2) * 0.8;
            const val = f.dpGrid[i]?.[w] ?? 0;
            const h = Math.max(0.14, 0.14 + val * 0.18);
            cell.scale.y = THREE.MathUtils.damp(cell.scale.y, h, 12, dt);
            cell.position.y = cell.scale.y * 0.5;
            const isCur = f.dpCur && f.dpCur[0] === i && f.dpCur[1] === w;
            const kStr = `${i},${w}`;
            if (traceSet.has(kStr)) {
              mat.color.setHex(0x10b981);
              mat.emissive.setHex(0x059669);
              mat.emissiveIntensity = 0.85 + Math.sin(tNow * 3 + i + w) * 0.15;
              eMat.color.setHex(0x6ee7b7);
              eMat.opacity = 0.9;
            } else if (isCur) {
              mat.color.setHex(0xfbbf24);
              mat.emissive.setHex(0xd97706);
              mat.emissiveIntensity = 0.95 + Math.sin(tNow * 5) * 0.2;
              eMat.color.setHex(0xfef08a);
              eMat.opacity = 0.95;
              focusFound = true;
              setTroikaLabel(dpFocusLbl, `dp[${i}][${w}]=${val}`, cell.position.x, cell.scale.y + 0.45, cell.position.z, 0xfef08a, true);
              if (stepChanged) {
                csParticlePool.spawn(cell.position.x, cell.scale.y + 0.12, cell.position.z, (Math.random() - 0.5) * 1.1, 1.0, (Math.random() - 0.5) * 1.1, 0.6, 0.85, 0xfbbf24);
              }
            } else if (depSet.has(kStr)) {
              mat.color.setHex(0x22d3ee);
              mat.emissive.setHex(0x0891b2);
              mat.emissiveIntensity = 0.65 + Math.sin(tNow * 3.5 + w) * 0.12;
              eMat.color.setHex(0xa5f3fc);
              eMat.opacity = 0.85;
            } else if (val > 0) {
              mat.color.setHex(0x38bdf8);
              mat.emissive.setHex(0x0369a1);
              mat.emissiveIntensity = 0.28;
              eMat.color.setHex(0x7dd3fc);
              eMat.opacity = 0.5;
            } else {
              mat.color.setHex(0x1e293b);
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
              eMat.color.setHex(0x334155);
              eMat.opacity = 0.35;
            }
          }
        }
        if (!focusFound) {
          setTroikaLabel(dpFocusLbl, '', 0, 0, 0, 0xfef08a, false);
        }
      } else if (m === 'flow_network_3d' && f.flowEdges) {
        const augSet = new Set<string>();
        const ap = f.flowAugPath || [];
        for (let k = 0; k < ap.length - 1; k++) {
          augSet.add(`${ap[k]}->${ap[k + 1]}`);
          augSet.add(`${ap[k + 1]}->${ap[k]}`);
        }
        const augNodeSet = new Set(ap);
        flowNodeMeshes.forEach((sp, i) => {
          const mat = flowNodeMats[i];
          const inAug = augNodeSet.has(i);
          mat.emissiveIntensity = inAug ? 1.05 : 0.4;
          sp.scale.setScalar(inAug ? 1.15 + Math.sin(tNow * 4) * 0.05 : 1);
          const [nx, ny, nz] = FLOW_NODES_3D[i];
          const txt = i === 0 ? 'S' : i === 5 ? `T (Σ=${f.flowTotal ?? 0})` : `N${i}`;
          setTroikaLabel(flowNodeLabels[i], txt, nx, ny + 0.58, nz, inAug ? 0xfef08a : i === 5 ? 0xfbbf24 : 0xe2e8f0, true);
        });
        flowPipes.forEach((pipe, idx) => {
          const fe = f.flowEdges![idx];
          if (!fe || !FLOW_NODES_3D[fe.u] || !FLOW_NODES_3D[fe.v]) {
            pipe.outer.visible = false;
            pipe.core.visible = false;
            pipe.arrow.visible = false;
            setTroikaLabel(pipe.lbl, '', 0, 0, 0, 0xa7f3d0, false);
            return;
          }
          pipe.outer.visible = true;
          pipe.core.visible = true;
          const [ax, ay, az] = FLOW_NODES_3D[fe.u];
          const [bx, by, bz] = FLOW_NODES_3D[fe.v];
          alignCylinderEdge(pipe.outer, ax, ay, az, bx, by, bz, 1);
          const ratio = Math.max(0.1, Math.min(1, fe.flow / Math.max(1, fe.cap)));
          alignCylinderEdge(pipe.core, ax, ay, az, bx, by, bz, ratio);
          alignArrowCone(pipe.arrow, ax, ay, az, bx, by, bz, 0.5);
          const onAug = augSet.has(`${fe.u}->${fe.v}`);
          pipe.coreMat.color.setHex(onAug ? 0xfbbf24 : fe.flow === fe.cap ? 0x22d3ee : 0x10b981);
          pipe.coreMat.emissive.setHex(onAug ? 0xf59e0b : fe.flow > 0 ? 0x059669 : 0x0f172a);
          pipe.coreMat.emissiveIntensity = onAug ? 1.1 : fe.flow > 0 ? 0.65 : 0.1;
          pipe.outerMat.opacity = onAug ? 0.45 : 0.22;
          setTroikaLabel(
            pipe.lbl,
            `${fe.flow}/${fe.cap}`,
            (ax + bx) * 0.5,
            (ay + by) * 0.5 + 0.24,
            (az + bz) * 0.5,
            onAug ? 0xfef08a : 0xa7f3d0,
            true
          );
        });

        if (ap.length >= 2) {
          const segCount = ap.length - 1;
          const cycle = (tNow * 1.15) % segCount;
          const segIdx = Math.min(segCount - 1, Math.floor(cycle));
          const segT = cycle - segIdx;
          const a = FLOW_NODES_3D[ap[segIdx]];
          const b = FLOW_NODES_3D[ap[segIdx + 1]];
          if (a && b) {
            const px = THREE.MathUtils.lerp(a[0], b[0], segT);
            const py = THREE.MathUtils.lerp(a[1], b[1], segT);
            const pz = THREE.MathUtils.lerp(a[2], b[2], segT);
            csPacketOrb.visible = true;
            csPacketOrb.position.set(px, py, pz);
            if (cycle < 0.06) csPacketTrail.clear();
            csPacketTrail.pushAndRender(px, py, pz, camera, 0.01, 30);
            packetShown = true;
          }
        }
      } else if (m === 'spatial_octree_3d') {
        const obsSet = new Set(f.octObstacles || []);
        const sc = f.octStart || [0, 0, 0];
        const gc = f.octGoal || [3, 3, 3];
        octStartHalo.position.set((sc[0] - 1.5) * 0.9, 0.65 + sc[1] * 0.9, (sc[2] - 1.5) * 0.9);
        octGoalHalo.position.set((gc[0] - 1.5) * 0.9, 0.65 + gc[1] * 0.9, (gc[2] - 1.5) * 0.9);
        setTroikaLabel(octStartLbl, `S(${sc.join(',')})`, (sc[0] - 1.5) * 0.9, 0.65 + sc[1] * 0.9 + 0.52, (sc[2] - 1.5) * 0.9, 0x22d3ee, true);
        setTroikaLabel(octGoalLbl, `G(${gc.join(',')})`, (gc[0] - 1.5) * 0.9, 0.65 + gc[1] * 0.9 + 0.52, (gc[2] - 1.5) * 0.9, 0xfbbf24, true);

        const visSet = new Set((f.octVisited || []).map(([x, y, z]) => `${x},${y},${z}`));
        const frontSet = new Set((f.octFrontier || []).map(([x, y, z]) => `${x},${y},${z}`));
        const pathSet = new Set((f.octPath || []).map(([x, y, z]) => `${x},${y},${z}`));
        const curKey = f.octCurrent ? `${f.octCurrent[0]},${f.octCurrent[1]},${f.octCurrent[2]}` : '';
        octGroup.rotation.y = Math.sin(tNow * 0.25) * 0.2;

        octVoxels.forEach(({ mesh, mat, edgeMat }, k) => {
          if (obsSet.has(k)) {
            mat.color.setHex(0x334155);
            mat.emissive.setHex(0xf43f5e);
            mat.emissiveIntensity = 0.16;
            mat.opacity = 0.92;
            edgeMat.color.setHex(0xfb7185);
            edgeMat.opacity = 0.7;
            mesh.scale.setScalar(0.95);
            return;
          }
          if (k === curKey) {
            mat.color.setHex(0xfbbf24);
            mat.emissive.setHex(0xf59e0b);
            mat.emissiveIntensity = 1.2;
            mat.opacity = 0.95;
            edgeMat.color.setHex(0xfef08a);
            edgeMat.opacity = 0.95;
            mesh.scale.setScalar(1.08);
            if (stepChanged) {
              csParticlePool.spawn(mesh.position.x, mesh.position.y + 0.15, mesh.position.z, (Math.random() - 0.5) * 1.2, 1.0, (Math.random() - 0.5) * 1.2, 0.65, 0.9, 0xfbbf24);
            }
          } else if (pathSet.has(k)) {
            mat.color.setHex(0x10b981);
            mat.emissive.setHex(0x059669);
            mat.emissiveIntensity = 1.0;
            mat.opacity = 0.92;
            edgeMat.color.setHex(0x6ee7b7);
            edgeMat.opacity = 0.9;
            mesh.scale.setScalar(0.95);
          } else if (frontSet.has(k)) {
            mat.color.setHex(0x22d3ee);
            mat.emissive.setHex(0x06b6d4);
            mat.emissiveIntensity = 0.75;
            mat.opacity = 0.68;
            edgeMat.color.setHex(0xa5f3fc);
            edgeMat.opacity = 0.75;
            mesh.scale.setScalar(0.84);
          } else if (visSet.has(k)) {
            mat.color.setHex(0x38bdf8);
            mat.emissive.setHex(0x0284c7);
            mat.emissiveIntensity = 0.35;
            mat.opacity = 0.36;
            edgeMat.color.setHex(0x7dd3fc);
            edgeMat.opacity = 0.45;
            mesh.scale.setScalar(0.72);
          } else {
            mat.color.setHex(0x0f172a);
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
            mat.opacity = 0.08;
            edgeMat.color.setHex(0x1e3a5f);
            edgeMat.opacity = 0.22;
            mesh.scale.setScalar(0.62);
          }
        });
      }

      if (!packetShown && csPacketOrb.visible) {
        csPacketOrb.visible = false;
        csPacketTrail.clear();
      }

      csParticlePool.update(dt, 0);
      if (autoOrbitRef.current) {
        applySphericalOrbitDelta(
          camera,
          controls.target,
          dt * 0.36,
          0,
          0,
          controls.minDistance || 3.2,
          controls.maxDistance || 24
        );
      }
      controls.update();
      updateBillboardLabels(scene, camera);

      if (pipeline) pipeline.render(dt);
      else renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else rafId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else rafId = requestAnimationFrame(tick);

    const unsubRemote = subscribeRemoteCommand((cmd) => {
      if (cmd.type === 'orbit') {
        applySphericalOrbitDelta(
          camera,
          controls.target,
          cmd.yawDelta,
          cmd.pitchDelta,
          cmd.zoomDelta,
          controls.minDistance || 3.2,
          controls.maxDistance || 24
        );
        controls.update();
      } else if (cmd.type === 'reset_view') {
        resetCamRef.current?.();
      } else if (cmd.type === 'toggle_play') {
        setIsPlaying((prev) => !prev);
      } else if (cmd.type === 'slide_prev') {
        setIsPlaying(false);
        setStepIdx((prev) => Math.max(0, prev - 1));
      } else if (cmd.type === 'slide_next') {
        setIsPlaying(false);
        setStepIdx((prev) => prev + 1);
      }
    });

    return () => {
      unsubRemote();
      alive = false;
      canvasElRef.current = null;
      resetCamRef.current = null;
      camPresetRef.current = null;
      capturePngRef.current = null;
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      ro.disconnect();
      controls.removeEventListener('start', cancelCamAnim);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      pipeline?.dispose();
      csParticlePool.dispose();
      csPacketTrail.dispose();
      stageTexture?.dispose();
      scene.traverse((obj) => {
        if (obj.userData?.isBillboardLabel && typeof (obj as any).dispose === 'function') {
          (obj as any).dispose();
          return;
        }
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.LineSegments).isLineSegments) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      envRT.dispose();
      renderer.dispose();
    };
  }, [perfMode]);

  const activeMeta = MODE_CATALOG.find((c) => c.id === mode) || MODE_CATALOG[0];
  const activeCodeLines =
    mode === 'sort_3d' && sortAlgo === 'mergesort' && activeMeta.mergeCode
      ? activeMeta.mergeCode
      : activeMeta.code;

  const progressPct = Math.round(((safeStepIdx + 1) / Math.max(1, steps.length)) * 100);
  const statusBadge =
    mode === 'stack_queue_3d'
      ? { text: 'INTERACTIVE OPS', cls: 'text-amber-300' }
      : isPlaying
      ? { text: 'ĐANG CHẠY 3D', cls: 'text-emerald-400' }
      : safeStepIdx >= steps.length - 1
      ? { text: 'HOÀN TẤT', cls: 'text-cyan-300' }
      : { text: 'ĐANG DỪNG', cls: 'text-amber-300' };

  const renderInputControls = () => {
    switch (mode) {
      case 'sort_3d':
        return (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className={cyberSegWrapCls}>
              <button
                type="button"
                onClick={() => setSortAlgo('quicksort')}
                className={cyberSegBtnCls(sortAlgo === 'quicksort')}
              >
                QuickSort 3D
              </button>
              <button
                type="button"
                onClick={() => setSortAlgo('mergesort')}
                className={cyberSegBtnCls(sortAlgo === 'mergesort')}
              >
                MergeSort 3D
              </button>
            </div>
            <label className="flex items-center gap-1.5 text-xs flex-1 min-w-[200px]">
              <span className="font-semibold text-cyan-200/85 shrink-0">Mảng (3–14 số):</span>
              <input
                type="text"
                value={sortText}
                onChange={(e) => setSortText(e.target.value)}
                placeholder="7, 3, 9, 2, 6, 4, 8, 5, 1"
                className={`w-full ${cyberInputCls}`}
              />
            </label>
            <button
              type="button"
              onClick={() =>
                setSortText(
                  Array.from({ length: 10 }, () => Math.floor(Math.random() * 16) + 1).join(', ')
                )
              }
              className={`${cyberBtnCls} inline-flex items-center gap-1`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{isEn ? 'Random' : 'Ngẫu nhiên'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSortText('12, 10, 8, 7, 5, 4, 3, 2, 1')}
              className={cyberBtnCls}
            >
              Đảo ngược
            </button>
          </div>
        );

      case 'bst_3d':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 text-xs flex-1 min-w-[220px]">
                <span className="font-semibold text-cyan-200/85 shrink-0">Nút BST (tối đa 15):</span>
                <input
                  type="text"
                  value={bstArrText}
                  onChange={(e) => setBstArrText(e.target.value)}
                  className={`w-full ${cyberInputCls}`}
                />
              </label>
              <label className="flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-cyan-200/85 shrink-0">Tìm Key:</span>
                <input
                  type="number"
                  value={bstTargetInput}
                  onChange={(e) => setBstTargetInput(Number(e.target.value))}
                  className={`w-20 tabular-nums ${cyberInputCls}`}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  const arr = [50, 28, 74, 15, 40, 62, 88, 9, 21, 35, 46, 58, 69, 81, 95];
                  setBstArrText(arr.join(', '));
                  setBstTargetInput(46);
                }}
                className={cyberBtnCls}
              >
                Mẫu 15 nút
              </button>
              <button
                type="button"
                onClick={() => {
                  const pool = Array.from({ length: 11 }, () => Math.floor(Math.random() * 88) + 10);
                  const uniq = Array.from(new Set(pool));
                  setBstArrText(uniq.join(', '));
                  setBstTargetInput(uniq[Math.floor(uniq.length / 2)] ?? 50);
                }}
                className={`${cyberBtnCls} inline-flex items-center gap-1`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Ngẫu nhiên</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400 font-mono">Chọn nhanh Key:</span>
              {parsedBstArr.slice(0, 8).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBstTargetInput(val)}
                  className={`px-2 py-0.5 rounded font-mono font-bold border cursor-pointer ${
                    bstTargetInput === val
                      ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                      : 'bg-[#020710] border-cyan-500/25 text-cyan-200 hover:border-emerald-400/60'
                  }`}
                >
                  {val}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setBstTargetInput(777)}
                className={`px-2 py-0.5 rounded font-mono font-bold border cursor-pointer ${
                  bstTargetInput === 777
                    ? 'bg-rose-500 border-rose-300 text-white'
                    : 'bg-[#020710] border-rose-500/30 text-rose-300 hover:border-rose-400'
                }`}
              >
                777 (Miss)
              </button>
            </div>
          </div>
        );

      case 'graph_3d':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-cyan-200/85">Đỉnh bắt đầu S:</span>
                <select
                  value={graphStart}
                  onChange={(e) => setGraphStart(Number(e.target.value))}
                  className={cyberInputCls}
                >
                  {Array.from({ length: parsedGraph.nodeCount }, (_, idx) => (
                    <option key={idx} value={idx}>
                      V{idx}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={graphDirected}
                  onChange={(e) => setGraphDirected(e.target.checked)}
                  className="rounded border-cyan-500/40 bg-[#020710] accent-emerald-400"
                />
                <span className="font-medium text-cyan-100">Đồ thị có hướng</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setGraphEdgeText(DEFAULT_GRAPH_EDGES_TEXT);
                  setGraphStart(0);
                }}
                className={cyberBtnCls}
              >
                Mẫu 6 đỉnh
              </button>
              <button
                type="button"
                onClick={() => {
                  const lines: string[] = [];
                  for (let i = 0; i < 6; i++) {
                    const nxt = (i + 1) % 6;
                    lines.push(`${i} ${nxt} ${Math.floor(Math.random() * 8) + 1}`);
                    if (i < 3) lines.push(`${i} ${i + 3} ${Math.floor(Math.random() * 9) + 2}`);
                  }
                  setGraphEdgeText(lines.join('\n'));
                  setGraphStart(0);
                }}
                className={`${cyberBtnCls} inline-flex items-center gap-1`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Ngẫu nhiên</span>
              </button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="text-xs font-semibold text-cyan-200/85 shrink-0">Cạnh (u v w):</span>
              <textarea
                rows={2}
                value={graphEdgeText}
                onChange={(e) => setGraphEdgeText(e.target.value)}
                placeholder="0 1 4"
                className={`flex-1 ${cyberInputCls}`}
              />
            </div>
          </div>
        );

      case 'maze_3d':
        return (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs text-cyan-200/90 font-semibold">
                Bấm vào ô để bật/tắt tường chắn 3D (S = (0,0), G = (6,6)):
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setMazeWalls(DEFAULT_MAZE_WALLS.map((r) => [...r]))}
                  className={cyberBtnCls}
                >
                  Mê cung chuẩn
                </button>
                <button
                  type="button"
                  onClick={() => setMazeWalls(Array.from({ length: 7 }, () => Array(7).fill(0)))}
                  className={cyberBtnCls}
                >
                  Sân trống
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = Array.from({ length: 7 }, (_, r) =>
                      Array.from({ length: 7 }, (_, c) => {
                        if ((r === 0 && c === 0) || (r === 6 && c === 6)) return 0;
                        return Math.random() < 0.28 ? 1 : 0;
                      })
                    );
                    setMazeWalls(next);
                  }}
                  className={`${cyberBtnCls} inline-flex items-center gap-1`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Ngẫu nhiên tường</span>
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-0.5 p-1.5 rounded-lg bg-[#020710] border border-cyan-500/30">
              {mazeWalls.map((row, r) =>
                row.map((cell, c) => {
                  const isStart = r === 0 && c === 0;
                  const isGoal = r === 6 && c === 6;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      disabled={isStart || isGoal}
                      onClick={() =>
                        setMazeWalls((prev) =>
                          prev.map((pr, ri) =>
                            ri === r ? pr.map((pv, ci) => (ci === c ? (pv ? 0 : 1) : pv)) : pr
                          )
                        )
                      }
                      className={`w-5 h-5 rounded-xs text-[9px] font-mono font-bold transition-colors ${
                        isStart
                          ? 'bg-cyan-500 text-slate-950'
                          : isGoal
                          ? 'bg-amber-400 text-slate-950'
                          : cell === 1
                          ? 'bg-slate-600 hover:bg-slate-500 text-white cursor-pointer'
                          : 'bg-slate-900 hover:bg-emerald-900/60 border border-slate-800 cursor-pointer'
                      }`}
                      title={`(${r},${c})`}
                    >
                      {isStart ? 'S' : isGoal ? 'G' : ''}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );

      case 'stack_queue_3d':
        return (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className={cyberSegWrapCls}>
              <button
                type="button"
                onClick={() => {
                  setSqKind('stack');
                  setSqLabel('Chuyển chế độ Stack (LIFO - Vào sau ra trước)');
                }}
                className={cyberSegBtnCls(sqKind === 'stack')}
              >
                Stack (LIFO)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSqKind('queue');
                  setSqLabel('Chuyển chế độ Queue (FIFO - Vào trước ra trước)');
                }}
                className={cyberSegBtnCls(sqKind === 'queue')}
              >
                Queue (FIFO)
              </button>
            </div>
            <label className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-cyan-200/85">Giá trị Push:</span>
              <input
                type="number"
                value={sqPushInput}
                onChange={(e) => setSqPushInput(Number(e.target.value))}
                className={`w-20 tabular-nums ${cyberInputCls}`}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                if (sqItems.length >= 9) return;
                const val = Number.isFinite(sqPushInput) ? Math.round(sqPushInput) : 0;
                setSqItems((prev) => [...prev, val]);
                setSqLabel(`Push(${val}) vào ${sqKind === 'stack' ? 'đỉnh Stack' : 'cuối Queue'}`);
                setSqPushInput(Math.floor(Math.random() * 89 + 10));
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              + Push({sqPushInput})
            </button>
            <button
              type="button"
              onClick={() => {
                if (sqItems.length === 0) return;
                const removed = sqKind === 'stack' ? sqItems[sqItems.length - 1] : sqItems[0];
                setSqItems((prev) => (sqKind === 'stack' ? prev.slice(0, -1) : prev.slice(1)));
                setSqLabel(`Pop() lấy ra phần tử ${removed}`);
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
            >
              - Pop
            </button>
            <button
              type="button"
              onClick={() => {
                setSqItems([12, 25, 38, 44]);
                setSqLabel('Khôi phục dữ liệu mẫu [12, 25, 38, 44]');
              }}
              className={cyberBtnCls}
            >
              Mẫu
            </button>
            <button
              type="button"
              onClick={() => {
                setSqItems([]);
                setSqLabel('Đã làm rỗng cấu trúc dữ liệu');
              }}
              className={cyberBtnCls}
            >
              Xóa rỗng
            </button>
          </div>
        );

      case 'segtree_3d':
        return (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className={cyberSegWrapCls}>
              <button
                type="button"
                onClick={() => setSegOp('query')}
                className={cyberSegBtnCls(segOp === 'query')}
              >
                Query [L..R]
              </button>
              <button
                type="button"
                onClick={() => setSegOp('update')}
                className={cyberSegBtnCls(segOp === 'update')}
              >
                Update a[idx]
              </button>
            </div>
            <label className="flex items-center gap-1.5 text-xs flex-1 min-w-[180px]">
              <span className="font-semibold text-cyan-200/85 shrink-0">Mảng (tối đa 8):</span>
              <input
                type="text"
                value={segArrText}
                onChange={(e) => setSegArrText(e.target.value)}
                className={`w-full ${cyberInputCls}`}
              />
            </label>
            {segOp === 'query' ? (
              <div className="flex items-center gap-2 text-xs text-cyan-200/85">
                <label className="flex items-center gap-1">
                  <span>L:</span>
                  <input
                    type="number"
                    min={0}
                    max={parsedSegArr.length - 1}
                    value={segQL}
                    onChange={(e) => setSegQL(Number(e.target.value))}
                    className={`w-14 tabular-nums ${cyberInputCls}`}
                  />
                </label>
                <label className="flex items-center gap-1">
                  <span>R:</span>
                  <input
                    type="number"
                    min={0}
                    max={parsedSegArr.length - 1}
                    value={segQR}
                    onChange={(e) => setSegQR(Number(e.target.value))}
                    className={`w-14 tabular-nums ${cyberInputCls}`}
                  />
                </label>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-cyan-200/85">
                <label className="flex items-center gap-1">
                  <span>idx:</span>
                  <input
                    type="number"
                    min={0}
                    max={parsedSegArr.length - 1}
                    value={segUpdIdx}
                    onChange={(e) => setSegUpdIdx(Number(e.target.value))}
                    className={`w-14 tabular-nums ${cyberInputCls}`}
                  />
                </label>
                <label className="flex items-center gap-1">
                  <span>val:</span>
                  <input
                    type="number"
                    value={segUpdVal}
                    onChange={(e) => setSegUpdVal(Number(e.target.value))}
                    className={`w-16 tabular-nums ${cyberInputCls}`}
                  />
                </label>
              </div>
            )}
          </div>
        );

      case 'trie_3d':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 text-xs flex-1 min-w-[200px]">
                <span className="font-semibold text-cyan-200/85 shrink-0">Từ điển Trie:</span>
                <input
                  type="text"
                  value={trieDictText}
                  onChange={(e) => setTrieDictText(e.target.value)}
                  className={`w-full ${cyberInputCls}`}
                />
              </label>
              <label className="flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-cyan-200/85 shrink-0">Tra cứu từ:</span>
                <input
                  type="text"
                  value={trieWord}
                  onChange={(e) => setTrieWord(e.target.value.toUpperCase())}
                  className={`w-28 uppercase ${cyberInputCls}`}
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400 font-mono">Chọn nhanh:</span>
              {parsedTrieDict.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setTrieWord(w)}
                  className={`px-2 py-0.5 rounded font-mono font-bold border cursor-pointer ${
                    trieWord === w
                      ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                      : 'bg-[#020710] border-cyan-500/25 text-cyan-200 hover:border-emerald-400/60'
                  }`}
                >
                  {w}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setTrieWord('CO')}
                className={`px-2 py-0.5 rounded font-mono font-bold border cursor-pointer ${
                  trieWord === 'CO'
                    ? 'bg-amber-400 border-amber-200 text-slate-950'
                    : 'bg-[#020710] border-amber-500/30 text-amber-300'
                }`}
              >
                CO (Prefix)
              </button>
            </div>
          </div>
        );

      case 'dp_table_3d':
        return (
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-1.5 text-xs flex-1 min-w-[200px]">
              <span className="font-semibold text-cyan-200/85 shrink-0">Đồ vật (w:v, tối đa 5):</span>
              <input
                type="text"
                value={dpItemsText}
                onChange={(e) => setDpItemsText(e.target.value)}
                placeholder="2:3, 3:4, 4:5, 5:8"
                className={`w-full ${cyberInputCls}`}
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold text-cyan-200/85 shrink-0">Sức chứa W:</span>
              <input
                type="number"
                min={2}
                max={9}
                value={dpCapacity}
                onChange={(e) => setDpCapacity(Math.max(2, Math.min(9, Number(e.target.value) || 7)))}
                className={`w-16 tabular-nums ${cyberInputCls}`}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setDpItemsText('2:3, 3:4, 4:5, 5:8');
                setDpCapacity(7);
              }}
              className={cyberBtnCls}
            >
              Mẫu chuẩn
            </button>
          </div>
        );

      case 'flow_network_3d':
        return (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-cyan-200/90 font-semibold">
                Nhập các cạnh có hướng (u v capacity) với đỉnh 0..5 (0=S, 5=T):
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setFlowEdgeText(DEFAULT_FLOW_EDGES_TEXT)}
                  className={cyberBtnCls}
                >
                  Mẫu 6 đỉnh chuẩn
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFlowEdgeText(['0 1 12', '0 2 5', '1 3 4', '1 4 8', '2 4 6', '3 5 9', '4 5 7'].join('\n'))
                  }
                  className={cyberBtnCls}
                >
                  Mạng thắt cổ chai
                </button>
              </div>
            </div>
            <textarea
              rows={2}
              value={flowEdgeText}
              onChange={(e) => setFlowEdgeText(e.target.value)}
              className={`w-full ${cyberInputCls}`}
            />
          </div>
        );

      case 'spatial_octree_3d':
        return (
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-cyan-300">Start (x,y,z):</span>
              {([0, 1, 2] as const).map((axis) => (
                <select
                  key={`s-${axis}`}
                  value={octStart[axis]}
                  onChange={(e) => {
                    const next: [number, number, number] = [...octStart];
                    next[axis] = Number(e.target.value);
                    setOctStart(next);
                  }}
                  className={`w-12 ${cyberInputCls}`}
                >
                  {[0, 1, 2, 3].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-amber-300">Goal (x,y,z):</span>
              {([0, 1, 2] as const).map((axis) => (
                <select
                  key={`g-${axis}`}
                  value={octGoal[axis]}
                  onChange={(e) => {
                    const next: [number, number, number] = [...octGoal];
                    next[axis] = Number(e.target.value);
                    setOctGoal(next);
                  }}
                  className={`w-12 ${cyberInputCls}`}
                >
                  {[0, 1, 2, 3].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setOctObstacles(DEFAULT_OCTREE_OBSTACLES)}
              className={cyberBtnCls}
            >
              Chướng ngại chuẩn
            </button>
            <button
              type="button"
              onClick={() => setOctObstacles([])}
              className={cyberBtnCls}
            >
              Mở thoáng
            </button>
            <button
              type="button"
              onClick={() => {
                const obs: string[] = [];
                for (let x = 0; x < 4; x++) {
                  for (let y = 0; y < 4; y++) {
                    for (let z = 0; z < 4; z++) {
                      if (Math.random() < 0.22) obs.push(`${x},${y},${z}`);
                    }
                  }
                }
                setOctObstacles(obs);
              }}
              className={`${cyberBtnCls} inline-flex items-center gap-1`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Ngẫu nhiên khối</span>
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      ref={stageRef}
      style={
        {
          '--algo-accent': activeMeta.accent
        } as React.CSSProperties
      }
      className={
        isFullscreen
          ? 'fixed inset-0 z-[220] w-screen h-[100dvh] overflow-y-auto bg-[#020813] p-3 sm:p-5 flex flex-col gap-3'
          : 'space-y-4'
      }
    >
      {/* Sleek Cybernetic HUD Header Bar (matching 2D AlgorithmVisualizer) */}
      <div
        className="relative overflow-hidden rounded-2xl p-3.5 sm:p-4 bg-gradient-to-br from-[#040b18] via-[#061224] to-[#08172e] text-white border shadow-[0_18px_50px_-15px_rgba(6,182,212,0.35)] shrink-0"
        style={{ borderColor: `${activeMeta.accent}48` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage: `radial-gradient(circle at 12% 30%, ${activeMeta.accent}33 0%, transparent 45%), linear-gradient(to right, rgba(56,189,248,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.08) 1px, transparent 1px)`,
            backgroundSize: '100% 100%, 24px 24px, 24px 24px'
          }}
        />
        <span className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-emerald-400/75 rounded-tl-xs" />
        <span className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-cyan-400/75 rounded-tr-xs" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            {onBack && !isFullscreen && (
              <button
                type="button"
                onClick={onBack}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isEn ? 'Back' : 'Quay lại'}</span>
              </button>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                <span className="font-extrabold tracking-wider" style={{ color: activeMeta.accent }}>
                  {activeMeta.codeTag}
                </span>
                <span className="text-slate-500">·</span>
                <span className="font-bold text-cyan-200/90">WEBGL 3D STAGE</span>
                <span className="text-slate-500">·</span>
                <span className="text-emerald-300 font-semibold tabular-nums">{activeMeta.tag}</span>
              </div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white mt-0.5">
                {isEn ? activeMeta.titleEn : activeMeta.titleVi}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={openRemoteModal}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                controllerCount > 0
                  ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-300'
                  : 'bg-[#081529] hover:border-emerald-400/60 border-cyan-500/35 text-sky-300'
              }`}
              title={
                isEn
                  ? 'Scan QR to use Phone as 3D Controller'
                  : 'Quét QR dùng Điện thoại điều khiển 3D & Thuyết trình từ xa'
              }
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{isEn ? 'QR Remote' : 'QR 3D'}</span>
              {controllerCount > 0 && (
                <span className="px-1 rounded-[3px] bg-emerald-500 text-slate-950 text-[10px] font-mono font-extrabold tabular-nums">
                  {controllerCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#081529] hover:border-emerald-400/60 border border-cyan-500/35 text-xs font-bold text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title={isFullscreen ? 'Thu nhỏ (Esc)' : 'Toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? (isEn ? 'Exit' : 'Thu nhỏ') : isEn ? 'Fullscreen' : 'Toàn màn hình'}</span>
            </button>
          </div>
        </div>

        {/* 10 Mode Selector Strip */}
        <div className="relative z-10 mt-3 pt-2.5 border-t border-cyan-500/15 flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1.5 scrollbar-none pb-0.5 sm:pb-0">
          {MODE_CATALOG.map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-[0_6px_18px_-4px_rgba(16,185,129,0.55)]'
                    : 'bg-[#020710]/90 border-cyan-500/20 text-slate-300 hover:border-emerald-400/45 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{isEn ? item.titleEn : item.titleVi}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Zone Workbench Layout: 65% Cyber 3D Stage + 35% Terminal Trace Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT ZONE: INPUT_STREAM + 3D Stage + Playback Transport + AI Tutor */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* Custom Data Input Panel (matching 2D INPUT_STREAM) */}
          <div className="rounded-2xl p-3.5 sm:p-4 bg-[#061121] border border-cyan-500/25 shadow-xs space-y-2.5 text-slate-200">
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300/90">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>INPUT_STREAM · Dữ Liệu Đầu Vào &amp; Tùy Chỉnh Trực Tiếp</span>
            </div>
            {renderInputControls()}
          </div>

          {/* Primary 3D Holographic Stage */}
          <div
            className="relative overflow-hidden rounded-2xl p-2 sm:p-2.5 algo-stage-grid text-white border shadow-[0_22px_60px_-18px_rgba(6,182,212,0.38)]"
            style={{ borderColor: `${activeMeta.accent}48` }}
          >
            <div
              className={`relative w-full rounded-xl overflow-hidden bg-[#040b18] ${
                isFullscreen ? 'h-[420px] sm:h-[520px]' : 'h-[300px] sm:h-[390px] lg:h-[440px]'
              }`}
            >
              <div ref={mountRef} className="absolute inset-0 w-full h-full touch-none" />

              {contextLost && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/90 text-emerald-300 text-xs font-mono">
                  Restoring 3D Code WebGL...
                </div>
              )}

              {/* Crisp Corner HUD Reticles */}
              <span className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-400/80 rounded-tl-xs z-10" />
              <span className="pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-cyan-400/80 rounded-tr-xs z-10" />
              <span className="pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-cyan-400/70 rounded-bl-xs z-10" />
              <span className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-400/70 rounded-br-xs z-10" />

              <div className="pointer-events-none absolute top-3 left-3.5 z-10 max-w-[calc(100%-240px)] truncate px-2.5 py-1 rounded-lg bg-[#020710]/90 border border-emerald-400/35 text-[11px] font-mono font-bold text-emerald-300">
                {activeMeta.codeTag} · {isEn ? activeMeta.titleEn : activeMeta.titleVi}
              </div>

              <div className="absolute top-3 right-3.5 z-10 flex items-center gap-1">
                <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg border border-cyan-500/30 bg-[#020710]/90">
                  {(['iso', 'top', 'front'] as const).map((cp) => (
                    <button
                      key={cp}
                      type="button"
                      onClick={() => camPresetRef.current?.(cp)}
                      className="px-1.5 py-1 rounded text-[10px] font-mono font-bold text-slate-300 hover:bg-slate-800 hover:text-emerald-300 cursor-pointer"
                      title={`Góc nhìn ${cp.toUpperCase()}`}
                    >
                      {cp.toUpperCase()}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setAutoOrbit((o) => !o)}
                  className={`min-w-[34px] min-h-[34px] flex items-center justify-center p-1.5 rounded-lg border cursor-pointer ${
                    autoOrbit
                      ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                      : 'border-cyan-500/30 bg-[#020710]/90 text-slate-200 hover:text-white'
                  }`}
                  title={autoOrbit ? 'Tắt xoay tự động' : 'Tự xoay 360°'}
                >
                  <RotateCw className={`w-3.5 h-3.5 ${autoOrbit ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => capturePngRef.current?.()}
                  className="min-w-[34px] min-h-[34px] flex items-center justify-center p-1.5 rounded-lg border border-cyan-500/30 bg-[#020710]/90 text-sky-300 hover:text-white cursor-pointer"
                  title="Chụp ảnh mô phỏng 3D (.png)"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <RecordVideoButton
                  isRecording={isRecording}
                  recordSeconds={recSeconds}
                  onToggle={toggleRecording}
                  compact
                />
                <button
                  type="button"
                  onClick={() => resetCamRef.current?.()}
                  className="min-w-[34px] min-h-[34px] flex items-center justify-center p-1.5 rounded-lg border border-cyan-500/30 bg-[#020710]/90 text-slate-200 hover:text-white cursor-pointer"
                  title="Reset 3D Camera"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Stage Telemetry Footer */}
            <div className="px-2 pt-2 pb-0.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
              <span className="text-emerald-300/85 font-bold truncate">
                {activeMeta.codeTag} · INTERACTIVE 3D WEBGL STAGE
              </span>
              <div className="flex flex-wrap items-center gap-3 tabular-nums shrink-0">
                <span>
                  Tiến độ: <strong className="text-emerald-300">{progressPct}%</strong>
                </span>
                <span>
                  Dòng lệnh: <strong className="text-amber-300">#{currentFrame.codeLine + 1}</strong>
                </span>
                <span>
                  Biến Watch: <strong className="text-cyan-300">{currentFrame.watchVars?.length || 0}</strong>
                </span>
                <span className="text-cyan-300/85">{activeMeta.tag}</span>
              </div>
            </div>
          </div>

          {/* Cyber Playback Scrubber Bar (matching 2D AlgorithmVisualizer) */}
          {mode !== 'stack_queue_3d' && (
            <div className="rounded-2xl p-3.5 bg-[#061121] border border-cyan-500/25 text-white shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap max-w-full scrollbar-none">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(0);
                    }}
                    title="Về bước đầu"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center p-2 rounded-lg border border-cyan-500/25 bg-[#020710] text-cyan-200 hover:border-emerald-400/60 hover:text-white shrink-0 cursor-pointer"
                  >
                    <ChevronFirst className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx((p) => Math.max(0, p - 1));
                    }}
                    disabled={safeStepIdx <= 0}
                    title="Lùi 1 bước"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center p-2 rounded-lg border border-cyan-500/25 bg-[#020710] text-cyan-200 disabled:opacity-35 hover:border-emerald-400/60 hover:text-white shrink-0 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (safeStepIdx >= steps.length - 1) setStepIdx(0);
                      setIsPlaying((p) => !p);
                    }}
                    className="min-h-[38px] flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 text-xs font-extrabold shadow-[0_8px_24px_-4px_rgba(16,185,129,0.55)] transition-all shrink-0 whitespace-nowrap cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>
                      {isPlaying
                        ? isEn
                          ? 'Pause'
                          : 'Tạm dừng'
                        : safeStepIdx >= steps.length - 1
                        ? isEn
                          ? 'Replay'
                          : 'Chạy lại'
                        : isEn
                        ? 'Run 3D'
                        : 'Chạy tự động'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx((p) => Math.min(steps.length - 1, p + 1));
                    }}
                    disabled={safeStepIdx >= steps.length - 1}
                    title="Tiến 1 bước"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center p-2 rounded-lg border border-cyan-500/25 bg-[#020710] text-cyan-200 disabled:opacity-35 hover:border-emerald-400/60 hover:text-white shrink-0 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(Math.max(0, steps.length - 1));
                    }}
                    title="Tới bước cuối"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center p-2 rounded-lg border border-cyan-500/25 bg-[#020710] text-cyan-200 hover:border-emerald-400/60 hover:text-white shrink-0 cursor-pointer"
                  >
                    <ChevronLast className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIdx(0);
                    }}
                    title="Đặt lại"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center p-2 rounded-lg border border-cyan-500/25 bg-[#020710] text-slate-400 hover:text-white shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#020710] border border-cyan-500/20">
                    {([0.5, 1, 2, 4] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSpeedMult(spd)}
                        className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold tabular-nums cursor-pointer ${
                          speedMult === spd
                            ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/40'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-mono font-bold text-cyan-200 tabular-nums">
                    Bước {safeStepIdx + 1} / {Math.max(1, steps.length)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      exportRowsToCsv(
                        `synapse-cs3d-${mode}-trace.csv`,
                        ['Step', 'Label', 'CodeLine', 'Variables'],
                        steps.map((s, idx) => [
                          idx + 1,
                          s.label,
                          s.codeLine + 1,
                          (s.watchVars || []).map((v) => `${v.name}=${v.value}`).join('; ')
                        ])
                      )
                    }
                    className="px-2 py-1 rounded-lg border border-cyan-500/25 bg-[#020710] text-[10px] font-mono font-bold text-emerald-300 hover:border-emerald-400/60 inline-flex items-center gap-1 cursor-pointer"
                    title="Xuất bảng lịch sử bước chạy CSV"
                  >
                    <Download className="w-3 h-3" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportJsonFile(`synapse-cs3d-${mode}-trace.json`, {
                        mode,
                        title: activeMeta.titleVi,
                        totalSteps: steps.length,
                        steps
                      })
                    }
                    className="px-2 py-1 rounded-lg border border-cyan-500/25 bg-[#020710] text-[10px] font-mono font-bold text-cyan-300 hover:border-cyan-400/60 inline-flex items-center gap-1 cursor-pointer"
                    title="Xuất toàn bộ kịch bản bước chạy 3D (JSON)"
                  >
                    <FileJson className="w-3 h-3" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(0, steps.length - 1)}
                value={safeStepIdx}
                onChange={(e) => {
                  setIsPlaying(false);
                  setStepIdx(Number(e.target.value));
                }}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>
          )}

          <CsStepAiTutorPanel
            isPaused={mode === 'stack_queue_3d' || !isPlaying}
            simCategory="3d"
            algorithmName={isEn ? activeMeta.titleEn : activeMeta.titleVi}
            stepNumber={mode === 'stack_queue_3d' ? Math.max(1, sqItems.length) : safeStepIdx + 1}
            totalSteps={mode === 'stack_queue_3d' ? Math.max(1, sqItems.length) : Math.max(1, steps.length)}
            stepTitle={mode === 'stack_queue_3d' ? sqLabel : currentFrame.label}
            stepDescription={
              mode === 'stack_queue_3d'
                ? `${sqKind.toUpperCase()}: [${sqItems.join(', ')}]`
                : currentFrame.label
            }
            activeCodeLineText={activeCodeLines[currentFrame.codeLine] || ''}
            variablesSummary={(currentFrame.watchVars || [])
              .map((v) => `${v.name}=${v.value}`)
              .join(' | ')}
            codeSnippet={activeCodeLines.join('\n')}
            isEn={isEn}
          />
        </div>

        {/* RIGHT ZONE: Terminal Step Explanation, WATCH_VARIABLES & PSEUDOCODE TRACE */}
        <div className="lg:col-span-4 space-y-4">
          {/* Step Status Card */}
          <div className="relative rounded-2xl p-4 bg-[#061121] border border-cyan-500/25 text-white shadow-xs space-y-2">
            <span className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-400/60" />
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className={`font-bold tracking-wider ${statusBadge.cls}`}>{statusBadge.text}</span>
              <span className="text-cyan-300/75 tabular-nums">
                STEP #{mode === 'stack_queue_3d' ? sqItems.length : safeStepIdx + 1}
              </span>
            </div>
            <h3 className="text-sm font-extrabold text-white leading-snug">{currentFrame.label}</h3>
            {mode === 'graph_3d' && currentFrame.graphDist && (
              <div className="grid grid-cols-3 gap-1.5 pt-1 font-mono text-[11px]">
                {currentFrame.graphDist.map((d, i) => (
                  <div
                    key={i}
                    className="p-1.5 rounded-lg bg-[#020710] border border-cyan-500/20 flex justify-between"
                  >
                    <span className="text-slate-400">V{i}</span>
                    <span className="text-cyan-300 font-bold tabular-nums">{d === Infinity ? '∞' : d}</span>
                  </div>
                ))}
              </div>
            )}
            {mode === 'flow_network_3d' && currentFrame.flowEdges && (
              <div className="grid grid-cols-2 gap-1.5 pt-1 font-mono text-[11px]">
                {currentFrame.flowEdges.map((e, i) => (
                  <div
                    key={i}
                    className="p-1.5 rounded-lg bg-[#020710] border border-cyan-500/20 flex justify-between"
                  >
                    <span className="text-slate-400">
                      {e.u === 0 ? 'S' : `N${e.u}`}→{e.v === 5 ? 'T' : `N${e.v}`}
                    </span>
                    <span className="text-emerald-300 font-bold tabular-nums">
                      {e.flow}/{e.cap}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* WATCH_VARIABLES Table (matching 2D AlgorithmVisualizer) */}
          <div className="rounded-2xl p-4 bg-[#061121] border border-emerald-500/25 text-white shadow-xs space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono font-bold text-emerald-300">
              <span>WATCH_VARIABLES</span>
              <span className="text-[10px] text-slate-400">LIVE STATE</span>
            </div>
            {currentFrame.watchVars && currentFrame.watchVars.length > 0 ? (
              <div className="divide-y divide-cyan-500/15 font-mono text-xs tabular-nums rounded-xl bg-[#020710] border border-cyan-500/20 px-3 py-1">
                {currentFrame.watchVars.map((v, idx) => (
                  <div key={idx} className="py-1.5 flex items-start justify-between gap-3">
                    <span className="text-slate-400 shrink-0">{v.name}</span>
                    <span
                      className={`text-right font-bold break-all ${
                        v.highlight === 'success'
                          ? 'text-emerald-400'
                          : v.highlight === 'warn'
                          ? 'text-rose-400'
                          : v.highlight === 'active'
                          ? 'text-amber-300'
                          : v.highlight === 'info'
                          ? 'text-cyan-300'
                          : 'text-slate-100'
                      }`}
                    >
                      {v.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic">Chưa có biến theo dõi.</div>
            )}
          </div>

          {/* PSEUDOCODE TRACE Terminal (with line numbers + blinking cursor) */}
          <div className="bg-[#020710] text-slate-200 rounded-2xl p-4 border border-cyan-500/25 shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span className="font-bold text-emerald-300">PSEUDOCODE TRACE</span>
              <span className="text-cyan-300 tabular-nums">{activeMeta.tag}</span>
            </div>
            <div className="space-y-0.5 font-mono text-[11px] leading-relaxed overflow-x-auto">
              {activeCodeLines.map((line, lIdx) => {
                const isActive = currentFrame.codeLine === lIdx;
                return (
                  <div
                    key={lIdx}
                    className={`px-2 py-0.5 rounded flex items-start gap-2 whitespace-pre border-l-2 ${
                      isActive
                        ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300 font-bold'
                        : 'border-transparent text-slate-300/85'
                    }`}
                  >
                    <span className="text-slate-500 select-none w-4 shrink-0 text-right tabular-nums">
                      {lIdx + 1}
                    </span>
                    <span>{line}</span>
                    {isActive && (
                      <span className="algo-cursor-blink inline-block w-1.5 h-3.5 bg-emerald-400 ml-1 self-center" />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="pt-2 border-t border-cyan-500/15 text-[11px] text-slate-400 leading-relaxed">
              Kéo chuột xoay 360° · Cuộn để thu phóng · Bấm bước trên thanh trượt hoặc sửa trực tiếp dữ liệu đầu vào.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
