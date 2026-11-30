import { useEffect, useRef, useState, type ReactNode } from "react";

interface ChatRevealProps {
  children: ReactNode;
  direction?: "up" | "left" | "right";
  delayMs?: number;
  className?: string;
}

export default function ChatReveal({
  children,
  direction = "up",
  delayMs = 0,
  className = "",
}: ChatRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const dirClass =
    direction === "left"
      ? "chat-reveal-left"
      : direction === "right"
        ? "chat-reveal-right"
        : "chat-reveal-up";

  return (
    <div
      ref={ref}
      className={`chat-reveal ${dirClass} ${visible ? "is-visible" : ""} ${className}`.trim()}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}
