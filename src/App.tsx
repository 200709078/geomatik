import { useState } from "react";
import GraphCanvas from "./components/GraphCanvas";

export default function App() {
  const [equation, setEquation] = useState("");
  const [lines, setLines] = useState<{ m: number; n: number }[]>([]);
  const [tool, setTool] = useState<"select" | "point" | "line">("select");
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]); // Noktalar için state eklendi

  function parseEquationOrPoint(input: string):
    | { type: "line"; m: number; n: number }
    | { type: "point"; x: number; y: number }
    | null {
    const eq = input.replace(/\s+/g, "").toLowerCase();

    // Doğru denklemi: y=mx+n
    const lineRegex = /^y=([+-]?\d*\.?\d*)x([+-]\d+\.?\d*)?$/;
    const lineMatch = eq.match(lineRegex);

    if (lineMatch) {
      let mStr = lineMatch[1];
      let nStr = lineMatch[2] || "+0";
      if (mStr === "" || mStr === "+") mStr = "1";
      else if (mStr === "-") mStr = "-1";
      const m = parseFloat(mStr);
      const n = parseFloat(nStr);
      if (isNaN(m) || isNaN(n)) return null;
      return { type: "line", m, n };
    }

    // Nokta: (x,y) veya x,y
    const pointRegex = /^\(?\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*\)?$/;
    const pointMatch = eq.match(pointRegex);

    if (pointMatch) {
      const x = parseFloat(pointMatch[1]);
      const y = parseFloat(pointMatch[2]);
      if (isNaN(x) || isNaN(y)) return null;
      return { type: "point", x, y };
    }

    return null;
  }

  const handleAddInput = () => {
    const parsed = parseEquationOrPoint(equation);
    if (parsed?.type === "line") {
      setLines((prev) => [...prev, { m: parsed.m, n: parsed.n }]);
      setEquation("");
    } else if (parsed?.type === "point") {
      setPoints((prev) => [...prev, { x: parsed.x, y: parsed.y }]);
      setEquation("");
    } else {
      alert("Geçersiz format! y=mx+n veya (x,y) şeklinde giriş yapınız.");
    }
  };

  const handleClear = () => {
    setLines([]);
    setPoints([]);
    setTool("select"); // Temizle butonuna basınca seçim aracı otomatik seçilsin
  };

  return (
    <div className="app">
      <div className="sidebar">
        <h2>GeoMatik</h2>
        <div className="tool-btn-group">
          <button
            className={`tool-btn${tool === "select" ? " active" : ""}`}
            onClick={() => setTool("select")}>
            <span className="tool-btn-icon">🖱️</span> Seçim
          </button>
          <button
            className={`tool-btn${tool === "point" ? " active" : ""}`}
            onClick={() => setTool("point")}>
            <span className="tool-btn-icon">•</span> Nokta
          </button>
          <button
            className={`tool-btn${tool === "line" ? " active" : ""}`}
            onClick={() => setTool("line")}>
            <span className="tool-btn-icon">／</span> Doğru
          </button>
        </div>

        <div className="equation-input-group">
          <label className="equation-label">Giriş:</label>
          <div className={`equation-input-wrapper${tool === "select" ? " disabled" : ""}`}>
            <span className="equation-input-icon">+</span>
            <input
              type="text"
              value={equation}
              placeholder='Giriş'
              onChange={(e) => setEquation(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleAddInput();
                }
              }}
              disabled={tool === "select"}
              className="equation-input"
            />
          </div>
        </div>

        {/* Temizle butonu */}
        <button
          className="clear-btn"
          onClick={handleClear}>🧹 Temizle</button>
      </div>

      <div className="canvas-wrapper" style={{ flex: 1 }}>
        <GraphCanvas
          lines={lines}
          sidebarWidth={320}
          tool={tool}
          points={points} // Noktalar prop olarak gönderildi
          setPoints={setPoints} // Nokta ekleme için callback gönderildi
        />
      </div>
    </div>
  );
}