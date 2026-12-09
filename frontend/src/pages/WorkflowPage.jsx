import { useState } from "react";
import { AGENT_NODES, AGENT_STAGES } from "../constants/clinical";
import { SectionCard, StatusBadge } from "../components/ClinicalCards";

export function WorkflowPage({ activeRecord, isAnalyzing }) {
  const [selectedId, setSelectedId] = useState("forecast_agent");
  const selectedNode = AGENT_NODES.find((n) => n.id === selectedId) || AGENT_NODES[0];
  const response = activeRecord?.response || null;

  const getNodeStatus = (node) => {
    if (isAnalyzing) {
      return { label: "Pipeline Running (Sync)", tone: "info" };
    }
    if (!response) {
      return { label: "Standby", tone: "neutral" };
    }
    if (!node.outputKey) {
      return { label: "Executed (Pass-Through)", tone: "normal" };
    }
    const val = response[node.outputKey];
    if (val === null || val === undefined) {
      return { label: "Returned Null", tone: "neutral" };
    }
    return { label: "Output Populated", tone: "normal" };
  };

  const kindTone = (kind) => {
    if (kind === "llm") return "info";
    if (kind === "rule") return "normal";
    return "neutral";
  };

  const kindLabel = (kind) => {
    if (kind === "llm") return "BioMistral-7B LLM";
    if (kind === "rule") return "Clinical Rule Agent";
    return "Orchestration Node";
  };

  const inspectedOutput =
    response && selectedNode.outputKey ? response[selectedNode.outputKey] : undefined;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Honest Execution Notice */}
      <SectionCard
        title="Hierarchical Multi-Agent LangGraph Topology (graph.py)"
        subtitle="12-node StateGraph(OverallState) combining parallel BioMistral-7B LLM inference with deterministic critical care rules"
        badge={
          <StatusBadge tone={isAnalyzing ? "info" : response ? "normal" : "neutral"}>
            {isAnalyzing
              ? "Executing POST /api/analyze"
              : response
              ? `Inspecting Output (${activeRecord.label})`
              : "Architecture Blueprint"}
          </StatusBadge>
        }
      >
        <div
          style={{
            background: "var(--bg-surface-muted)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 8,
            padding: "10px 14px",
            fontSize: 12.5,
            color: "var(--text-secondary)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span>
            <strong>Execution Mode:</strong> FastAPI <code className="mono">/api/analyze</code> invokes{" "}
            <code className="mono">graph.invoke(state)</code> synchronously and returns the completed state in one JSON response. Per-node live streaming is not emitted by the backend.
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <StatusBadge tone="info">3 LLM Nodes</StatusBadge>
            <StatusBadge tone="normal">7 Rule Nodes</StatusBadge>
            <StatusBadge tone="neutral">2 Orchestration Nodes</StatusBadge>
          </div>
        </div>
      </SectionCard>

      {/* Main Split: Interactive Graph Stages + Node Inspector */}
      <div className="grid-asymmetric">
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {AGENT_STAGES.map((stage, stageIdx) => {
            const stageNodes = AGENT_NODES.filter((n) => n.stageId === stage.id);
            const isParallel = stageNodes.length > 1;
            return (
              <div key={stage.id} style={{ display: "flex", flexDirection: "column", alignItems: "stretch" }}>
                <div
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "var(--radius-md)",
                    padding: "14px 16px",
                    boxShadow: "var(--shadow-xs)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>
                        {stage.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{stage.subtitle}</div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      {isParallel && <StatusBadge tone="warning">Parallel Fan-Out</StatusBadge>}
                      <StatusBadge tone={stage.mode === "LLM Inference" ? "info" : stage.mode === "Rule Engine" ? "normal" : "neutral"}>
                        {stage.mode}
                      </StatusBadge>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: `repeat(${stageNodes.length}, minmax(0, 1fr))`,
                      gap: 10,
                    }}
                  >
                    {stageNodes.map((node) => {
                      const selected = node.id === selectedId;
                      const status = getNodeStatus(node);
                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => setSelectedId(node.id)}
                          style={{
                            textAlign: "left",
                            padding: "12px 14px",
                            borderRadius: 10,
                            border: selected
                              ? "2px solid var(--brand-blue)"
                              : "1px solid var(--border-subtle)",
                            background: selected ? "var(--brand-blue-soft)" : "var(--bg-surface-muted)",
                            cursor: "pointer",
                            display: "flex",
                            flexDirection: "column",
                            gap: 6,
                            transition: "border-color 0.15s ease, background 0.15s ease",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: "var(--text-primary)" }}>
                              {node.id}
                            </span>
                            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--brand-navy)" }}>
                            {node.name}
                          </div>
                          <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{node.role}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {stageIdx < AGENT_STAGES.length - 1 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      padding: "4px 0",
                      color: "var(--brand-cyan)",
                      fontWeight: 700,
                      fontSize: 14,
                    }}
                    aria-hidden="true"
                  >
                    ↓
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right Inspector Panel */}
        <div style={{ position: "sticky", top: 76, alignSelf: "start" }}>
          <SectionCard
            title={selectedNode.name}
            subtitle={`Node ID: ${selectedNode.id}`}
            badge={<StatusBadge tone={kindTone(selectedNode.kind)}>{kindLabel(selectedNode.kind)}</StatusBadge>}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.65 }}>
                {selectedNode.description}
              </p>

              {selectedNode.model && (
                <div
                  style={{
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 8,
                    padding: "10px 12px",
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)" }}>
                    Configured LLM Model (Ollama)
                  </div>
                  <div className="mono" style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)", marginTop: 3, wordBreak: "break-all" }}>
                    {selectedNode.model}
                  </div>
                </div>
              )}

              <div className="grid-2" style={{ gap: 10 }}>
                <div
                  style={{
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 8,
                    padding: "10px 12px",
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", marginBottom: 4 }}>
                    Upstream Edges
                  </div>
                  <div className="mono" style={{ fontSize: 11.5, color: "var(--text-primary)" }}>
                    {selectedNode.upstream.join(", ")}
                  </div>
                </div>
                <div
                  style={{
                    background: "var(--bg-surface-muted)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 8,
                    padding: "10px 12px",
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", marginBottom: 4 }}>
                    Downstream Edges
                  </div>
                  <div className="mono" style={{ fontSize: 11.5, color: "var(--text-primary)" }}>
                    {selectedNode.downstream.join(", ")}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", marginBottom: 6 }}>
                  OverallState Keys Read
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {selectedNode.reads.map((k) => (
                    <span
                      key={k}
                      className="mono"
                      style={{
                        fontSize: 11,
                        padding: "3px 8px",
                        borderRadius: 6,
                        background: "var(--bg-surface-muted)",
                        border: "1px solid var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", marginBottom: 6 }}>
                  OverallState Keys Written
                </div>
                {selectedNode.writes.length === 0 ? (
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    Pass-through coordination node (writes no fields).
                  </div>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {selectedNode.writes.map((k) => (
                      <span
                        key={k}
                        className="mono"
                        style={{
                          fontSize: 11,
                          padding: "3px 8px",
                          borderRadius: 6,
                          background: "var(--brand-teal-soft)",
                          border: "1px solid var(--status-normal-border)",
                          color: "var(--brand-teal)",
                        }}
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", marginBottom: 6 }}>
                  {selectedNode.outputKey
                    ? `Live Output Slice (${selectedNode.outputKey})`
                    : "Agent Output"}
                </div>
                {!response ? (
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    Run or preview an analysis to inspect actual state output produced by this node.
                  </div>
                ) : !selectedNode.outputKey ? (
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    Routing node — coordinates execution graph edges without emitting a separate response payload field.
                  </div>
                ) : (
                  <pre
                    className="mono"
                    style={{
                      margin: 0,
                      padding: 12,
                      borderRadius: 8,
                      background: "var(--bg-surface-muted)",
                      border: "1px solid var(--border-subtle)",
                      fontSize: 11.5,
                      color: "var(--text-primary)",
                      overflowX: "auto",
                      maxHeight: 280,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                    }}
                  >
                    {JSON.stringify(inspectedOutput, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
