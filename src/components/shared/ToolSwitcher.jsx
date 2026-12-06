import React, { useState } from 'react';

export default function ToolSwitcher({ label, tools, theme, initialId }) {
  const [activeId, setActiveId] = useState(() => tools.some(tool => tool.id === initialId) ? initialId : tools[0].id);
  const { Component } = tools.find(({ id }) => id === activeId);

  return (
    <>
      <nav aria-label={`${label}選單`} className="mx-auto flex max-w-5xl flex-wrap gap-2 px-4 pt-5 sm:px-6">
        {tools.map(({ id, label: toolLabel }) => (
          <button
            key={id}
            type="button"
            aria-pressed={activeId === id}
            onClick={() => setActiveId(id)}
            className="min-h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm aria-pressed:border-gold aria-pressed:font-semibold dark:border-zinc-700 dark:bg-obsidian-surface dark:aria-pressed:border-gold"
          >
            {toolLabel}
          </button>
        ))}
      </nav>
      <div className="mx-auto max-w-5xl">
        <Component theme={theme} />
      </div>
    </>
  );
}
