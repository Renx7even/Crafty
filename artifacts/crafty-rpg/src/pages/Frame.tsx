import type { ReactNode } from 'react';

export type View = 'home' | 'rpg' | 'character' | 'assistant' | 'settings' | 'equipment-rules';

interface FrameProps {
  view: View;
  go: (view: View) => void;
  mode: string;
  summary: string;
  saveStatus: string;
  children: ReactNode;
}

const tiles: { view: View; glyph: string; title: string; text: string }[] = [
  { view: 'rpg', glyph: '⚔', title: 'RPG narrativo', text: 'Conduza campanhas, cenas e aventuras.' },
  { view: 'character', glyph: '♙', title: 'Personagens', text: 'Ficha, atributos, classes e equipamentos.' },
  { view: 'assistant', glyph: '✧', title: 'Assistente', text: 'Converse, organize ideias e peça ajuda.' },
  { view: 'settings', glyph: '⚙', title: 'Configuração de IA', text: 'Conecte um provedor compatível quando quiser.' },
];

const navItems: { view: View; icon: string; label: string }[] = [
  { view: 'home', icon: '⌂', label: 'Início' },
  { view: 'rpg', icon: '⚔', label: 'RPG' },
  { view: 'character', icon: '♙', label: 'Personagem' },
  { view: 'assistant', icon: '✧', label: 'Assistente' },
  { view: 'settings', icon: '⚙', label: 'Mais' },
];

export default function Frame({ view, go, mode, summary, saveStatus, children }: FrameProps) {
  return (
    <>
      <div className="app">
        <header className="top">
          <div className="brand">
            <div className="gear" aria-hidden="true">⚙</div>
            <div>
              Crafty
              <div className="sub">RPG · Assistente · Seu espaço criativo</div>
            </div>
          </div>
          <span className="pill" id="modePill">{mode}</span>
        </header>
        <main>
          <section id="home" className={view === 'home' ? 'view active' : 'view'}>
            <div className="hero">
              <div className="pill">IMAGINE · CONVERSE · EXPLORE</div>
              <h1>Seu RPG. Do seu jeito.</h1>
              <p>Crie personagens, construa mundos, continue suas histórias e use o assistente em um só lugar.</p>
              <div className="row">
                <button type="button" className="primary" onClick={() => go('rpg')}>Continuar RPG</button>
                <button type="button" onClick={() => go('character')}>Criar personagem</button>
              </div>
            </div>
            <div className="cards">
              {tiles.map((tile) => (
                <button type="button" className="tile" key={tile.view} onClick={() => go(tile.view)}>
                  <div className="glyph" aria-hidden="true">{tile.glyph}</div>
                  <b>{tile.title}</b>
                  <span>{tile.text}</span>
                </button>
              ))}
            </div>
            <div className="panel">
              <div className="row between">
                <h2>Seu espaço</h2>
                <span className="small" id="saveStatus">{saveStatus}</span>
              </div>
              <p className="muted" id="homeSummary">{summary}</p>
            </div>
          </section>
          {children}
        </main>
      </div>
      <nav className="nav" aria-label="Navegação principal">
        <div className="navin">
          {navItems.map((item) => (
            <button
              type="button"
              key={item.view}
              className={view === item.view ? 'active' : undefined}
              aria-current={view === item.view ? 'page' : undefined}
              onClick={() => go(item.view)}
            >
              <span className="ico" aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}
