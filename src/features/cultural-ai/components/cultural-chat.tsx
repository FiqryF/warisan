"use client";

import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import { useRef, useState } from "react";
import { chatExamples } from "../chat-examples";

export function CulturalChat() {
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const [example, setExample] = useState<(typeof chatExamples)[number]>();

  return (
    <>
      <button
        ref={launcher}
        type="button"
        className="cultural-chat-launcher ui-focus"
        aria-label="Buka Asisten Budaya AI"
        aria-haspopup="dialog"
        aria-controls="cultural-chat"
        onClick={() => dialog.current?.showModal()}
      >
        <MessageCircle size={26} aria-hidden="true" />
        <Sparkles
          size={12}
          className="cultural-chat-sparkle"
          aria-hidden="true"
        />
      </button>
      <dialog
        ref={dialog}
        id="cultural-chat"
        className="cultural-chat-dialog"
        aria-labelledby="cultural-chat-title"
        onClose={() => launcher.current?.focus({ preventScroll: true })}
      >
        <header className="cultural-chat-header">
          <div className="cultural-chat-header-inner">
            <span className="cultural-chat-mark">
              <Sparkles size={19} aria-hidden="true" />
            </span>
            <h2 id="cultural-chat-title">Asisten Budaya AI</h2>
            <button
              type="button"
              className="cultural-chat-close ui-focus"
              aria-label="Tutup Asisten Budaya AI"
              onClick={() => dialog.current?.close()}
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div className="cultural-chat-body">
          <div className="cultural-chat-intro">
            <h3>Kenali budaya Nusantara</h3>
            <p>
              Pratinjau percakapan. Pilih contoh di bawah untuk melihat jawaban
              editorial.
            </p>
          </div>
          <div className="cultural-chat-messages" aria-live="polite">
            {example && (
              <>
                <p className="cultural-chat-question">{example.question}</p>
                <p className="cultural-chat-answer">{example.answer}</p>
              </>
            )}
          </div>
          <div className="cultural-chat-examples">
            {chatExamples.map((item) => (
              <button
                key={item.question}
                type="button"
                className="ui-focus"
                onClick={() => setExample(item)}
              >
                <span>{item.question}</span>
                <Send size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
