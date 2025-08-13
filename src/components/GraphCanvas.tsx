import { useEffect, useRef } from "react";
import p5 from "p5";

type Line = { m: number; n: number };

type GraphCanvasProps = {
    lines: Line[];
    sidebarWidth: number;
    tool: "select" | "point" | "line";
    points: { x: number; y: number }[];
    setPoints: React.Dispatch<React.SetStateAction<{ x: number; y: number }[]>>;
};

export default function GraphCanvas({
    lines,
    sidebarWidth,
    tool,
    points,
    setPoints,
}: GraphCanvasProps) {
    const mountRef = useRef<HTMLDivElement>(null);
    const p5Instance = useRef<p5 | null>(null);

    // Pan ve zoom değerlerini ref ile saklıyoruz
    const offsetXRef = useRef<number>(window.innerWidth / 2 + sidebarWidth / 2);
    const offsetYRef = useRef<number>(window.innerHeight / 2);
    const scaleRef = useRef<number>(100);

    // Cursor state
    const isDraggingRef = useRef(false);

    // Son çizilen noktalar ve doğrular için ref
    const pointsRef = useRef<{ x: number; y: number }[]>([]);
    const linesRef = useRef<Line[]>([]);
    const toolRef = useRef<"select" | "point" | "line">("select");

    // React state değiştikçe ref'leri güncelle
    useEffect(() => {
        pointsRef.current = points;
    }, [points]);
    useEffect(() => {
        linesRef.current = lines;
    }, [lines]);
    useEffect(() => {
        toolRef.current = tool;
    }, [tool]);

    // Cursor değiştirme fonksiyonu
    function updateCursor() {
        if (!mountRef.current) return;
        if (tool === "select" && isDraggingRef.current) {
            mountRef.current.style.cursor = "grabbing";
        } else {
            mountRef.current.style.cursor = "default";
        }
    }

    useEffect(() => {
        updateCursor();
        // eslint-disable-next-line
    }, [tool]);

    useEffect(() => {
        if (!mountRef.current) return;

        const sketch = (p: p5) => {
            let W = window.innerWidth;
            let H = window.innerHeight;

            function toScreen(x: number, y: number) {
                return {
                    sx: offsetXRef.current + x * scaleRef.current,
                    sy: offsetYRef.current - y * scaleRef.current,
                };
            }
            function toWorld(sx: number, sy: number) {
                return {
                    x: (sx - offsetXRef.current) / scaleRef.current,
                    y: (offsetYRef.current - sy) / scaleRef.current,
                };
            }

            function drawAxes(
                xStart: number,
                xEnd: number,
                yStart: number,
                yEnd: number
            ) {
                p.push();

                // Yardımcı çizgiler
                p.strokeWeight(1);
                p.stroke(180);

                for (let x = xStart; x <= xEnd; x++) {
                    const sx = toScreen(x, 0).sx;
                    p.line(sx, 0, sx, H);
                    if (x !== 0) {
                        p.fill(50);
                        p.textAlign(p.CENTER, p.TOP);
                        p.textSize(12);
                        p.text(x.toString(), sx, offsetYRef.current + 4);
                    }
                }

                for (let y = yStart; y <= yEnd; y++) {
                    const sy = toScreen(0, y).sy;
                    p.line(0, sy, W, sy);
                    if (y !== 0) {
                        p.fill(50);
                        p.textAlign(p.RIGHT, p.CENTER);
                        p.textSize(12);
                        p.text(y.toString(), offsetXRef.current - 6, sy);
                    }
                }

                // Kalın eksen çizgileri
                p.strokeWeight(2);
                p.stroke(0);
                p.line(0, offsetYRef.current, W, offsetYRef.current); // x ekseni
                p.line(offsetXRef.current, 0, offsetXRef.current, H); // y ekseni
                p.pop();
            }

            let isDragging = false;
            let dragStart = { x: 0, y: 0 };
            let dragOffsetStart = { x: 0, y: 0 };

            p.setup = () => {
                p.createCanvas(W, H);
            };

            p.draw = () => {
                p.background(255);

                const xStart = Math.floor(toWorld(0, 0).x);
                const xEnd = Math.ceil(toWorld(W, 0).x);
                const yStart = Math.floor(toWorld(0, H).y);
                const yEnd = Math.ceil(toWorld(0, 0).y);

                drawAxes(xStart, xEnd, yStart, yEnd);

                p.push();
                p.fill("red");
                p.noStroke();
                for (const pt of pointsRef.current) {
                    const { sx, sy } = toScreen(pt.x, pt.y);
                    p.circle(sx, sy, 10);
                }
                p.pop();

                p.push();
                p.stroke("blue");
                p.strokeWeight(2);

                linesRef.current.forEach(({ m, n }) => {
                    const x1 = toWorld(0, 0).x;
                    const x2 = toWorld(W, 0).x;

                    const y1 = m * x1 + n;
                    const y2 = m * x2 + n;

                    const p1 = toScreen(x1, y1);
                    const p2 = toScreen(x2, y2);

                    p.line(p1.sx, p1.sy, p2.sx, p2.sy);
                });
                p.pop();
            };

            p.mousePressed = () => {
                if (
                    p.mouseX >= sidebarWidth &&
                    p.mouseX <= W &&
                    p.mouseY >= 0 &&
                    p.mouseY <= H
                ) {
                    if (toolRef.current === "select") {
                        // Pan başlat
                        isDragging = true;
                        isDraggingRef.current = true;
                        dragStart = { x: p.mouseX, y: p.mouseY };
                        dragOffsetStart = { x: offsetXRef.current, y: offsetYRef.current };
                        updateCursor();
                    } else if (toolRef.current === "point") {
                        // Nokta ekle
                        const worldPos = toWorld(p.mouseX, p.mouseY);
                        setPoints((prev) => [...prev, { x: worldPos.x, y: worldPos.y }]);
                    }
                }
            };

            p.mouseDragged = () => {
                if (toolRef.current === "select" && isDragging) {
                    offsetXRef.current = dragOffsetStart.x + (p.mouseX - dragStart.x);
                    offsetYRef.current = dragOffsetStart.y + (p.mouseY - dragStart.y);
                }
            };

            p.mouseReleased = () => {
                if (toolRef.current === "select" && isDragging) {
                    isDragging = false;
                    isDraggingRef.current = false;
                    updateCursor();
                }
            };

            p.mouseWheel = (event: WheelEvent) => {
                if (toolRef.current === "select") {
                    const zoomIntensity = 0.003;
                    scaleRef.current -= event.deltaY * zoomIntensity;
                    scaleRef.current = Math.min(Math.max(scaleRef.current, 10), 200);

                    const mouseWorldBefore = toWorld(p.mouseX, p.mouseY);
                    const mouseWorldAfter = toWorld(p.mouseX, p.mouseY);

                    offsetXRef.current += (mouseWorldBefore.x - mouseWorldAfter.x) * scaleRef.current;
                    offsetYRef.current += (mouseWorldBefore.y - mouseWorldAfter.y) * scaleRef.current;

                    event.preventDefault();
                }
            };

            p.windowResized = (_event?: UIEvent) => {
                W = window.innerWidth;
                H = window.innerHeight;
                p.resizeCanvas(W, H);
            };
        };

        // Sadece bir kez başlat
        p5Instance.current?.remove();
        p5Instance.current = new p5(sketch, mountRef.current);

        updateCursor();

        const handleResize = () => {
            p5Instance.current?.resizeCanvas(window.innerWidth, window.innerHeight);
        };
        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("resize", handleResize);
            p5Instance.current?.remove();
            if (mountRef.current) {
                mountRef.current.style.cursor = "default";
            }
        };
        // eslint-disable-next-line
    }, [sidebarWidth, tool]);

    return <div ref={mountRef} style={{ width: "100%", height: "100%" }} />;
}