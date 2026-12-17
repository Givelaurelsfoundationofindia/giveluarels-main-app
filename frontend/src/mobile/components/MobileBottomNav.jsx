import React from 'react';

// items: [{ key, label, icon, path, locked }]
export default function MobileBottomNav({ items, activeKey, onNavigate }) {
  return (
    <nav className="mobile-bottom-nav">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={[
            'mobile-bottom-nav-item',
            item.key === activeKey ? 'mobile-bottom-nav-item--active' : '',
            item.locked ? 'mobile-bottom-nav-item--locked' : '',
          ].filter(Boolean).join(' ')}
          onClick={() => onNavigate(item)}
          aria-current={item.key === activeKey ? 'page' : undefined}
          aria-label={item.locked ? `${item.label} (locked)` : item.label}
        >
          <span className="mobile-nav-icon" aria-hidden="true">{item.icon}</span>
          <span>{item.label}</span>
          {item.locked && <span className="mobile-nav-lock-dot" aria-hidden="true" />}
        </button>
      ))}
    </nav>
  );
}
