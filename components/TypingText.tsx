"use client";

import { useEffect, useRef, useState } from "react";

export function TypingText() {
  const [typed, setTyped] = useState("");
  const fullText = "Dibuat Oleh YOANES 😎✌️";

  const indexRef = useRef(0);
  const deletingRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      let i = indexRef.current;
      let deleting = deletingRef.current;

      setTyped(fullText.slice(0, i));

      if (!deleting) {
        i++;
        if (i > fullText.length) {
          deleting = true;
          i = fullText.length;
        }
      } else {
        i--;
        if (i < 0) {
          deleting = false;
          i = 0;
        }
      }

      indexRef.current = i;
      deletingRef.current = deleting;
    }, 150);

    return () => clearInterval(interval);
  }, []);

  // ✅ harus ada return JSX
  return (
    <span className="ml-10 text-blue-600 font-mono border-r-2 border-blue-600 pr-1 animate-pulse">
      {typed}
    </span>
  );
}
