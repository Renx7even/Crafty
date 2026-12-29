import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useGetCraftyStatus, useSendCraftyMessage } from '@workspace/api-client-react';
import type { NarrativeMessage } from '@workspace/api-client-react/src/generated/api.schemas';
import {
  Activity, AlertCircle, Anvil, ArrowDown, ArrowUp, BookOpen, Check, ChevronDown,
  CircleHelp, Clock3, Feather, Flame, Heart, Minus, Package,
  Plus, Send, Settings2, Shield, Sparkles, Sword, Trash2, WandSparkles,
} from 'lucide-react';

type Attribute = 'FOR' | 'INT' | 'DES' | 'RES' | 'CAR' | 'SORTE';
type Attributes = Record<Attribute, number>;
type ClassName = 'Guerreiro' | 'Bárbaro' | 'Paladino' | 'Monge' | 'Ladino' | 'Clérigo' | 'Mixer';
type Equipment = { name: string; heavy?: boolean; restricted?: boolean; resPenalty?: number; forPenalty?: number; desPenalty?: number };
type Character = {
  id: string; nome: string; conceito: string; classes: ClassName[]; atributosBase: Attributes;
  arma: Equipment; armadura: Equipment; botas: Equipment; filosofia: string;
  inventory: { id: string; name: string; spaces: number }[];
};
type Conversation = { messages: NarrativeMessage[] };
const STORAGE_CHARACTER = 'crafty.character.v1';
const STORAGE_CONVERSATION = 'crafty.conversation.v1';
const ATTRIBUTES: Attribute[] = ['FOR', 'INT', 'DES', 'RES', 'CAR', 'SORTE'];
const CLASS_LIST: ClassName[] = ['Guerreiro', 'Bárbaro', 'Paladino', 'Monge', 'Ladino', 'Clérigo', 'Mixer'];
const CLASS_BONUSES: Partial<Record<ClassName, Partial<Attributes>>> = {
  Guerreiro: { FOR: 5, RES: 3 },
  Bárbaro: { FOR: 3, RES: 5 },
  Paladino: { FOR: 4, INT: 2, RES: 2 },
  Monge: { FOR: 2, DES: 4, RES: 2 },
  Ladino: { DES: 5, CAR: 3 },
};
const WEAPON_OPTIONS = ['Espada curta', 'Espada média', 'Punhal', 'Adaga', 'Nunchakus', 'Manoplas de guerra', 'Outro'];
const ARMOR_OPTIONS = ['Sem armadura', 'Armadura leve', 'Armadura média', 'Armadura pesada', 'Outro'];
const BOOTS_OPTIONS = ['Botas leves', 'Botas pesadas', 'Outro'];
const emptyAttributes = (): Attributes => ({ FOR: 0, INT: 0, DES: 0, RES: 0, CAR: 0, SORTE: 0 });
const defaultCharacter = (): Character => ({
  id: crypto.randomUUID(), nome: '', conceito: '', classes: [], atributosBase: emptyAttributes(),
  arma: { name: '' }, armadura: { name: '' }, botas: { name: '' }, filosofia: '', inventory: [],
});
const readStorage = <T,>(key: string, fallback: T): T => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; }
};

function CraftyPage() {
  const [character, setCharacter] = useState<Character>(() => readStorage(STORAGE_CHARACTER, defaultCharacter()));
  const [conversation, setConversation] = useState<Conversation>(() => readStorage(STORAGE_CONVERSATION, { messages: [] }));
  const [draftMessage, setDraftMessage] = useState('');
  const [inventoryDraft, setInventoryDraft] = useState('');
  const [inventorySpaces, setInventorySpaces] = useState(1);
  const [model, setModel] = useState('');
  const [savedAt, setSavedAt] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [showAssistantSettings, setShowAssistantSettings] = useState(false);
  const [errorText, setErrorText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const statusQuery = useGetCraftyStatus();
  const sendMessage = useSendCraftyMessage();
  const status = statusQuery.data;

  useEffect(() => {
    localStorage.setItem(STORAGE_CHARACTER, JSON.stringify(character));
    setSavedAt(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  }, [character]);
  useEffect(() => { localStorage.setItem(STORAGE_CONVERSATION, JSON.stringify(conversation)); }, [conversation]);
  useEffect(() => {
    if (status?.model && !model) setModel(status.model);
  }, [status?.model, model]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [conversation.messages.length, sendMessage.isPending]);

  const baseTotal = useMemo(() => ATTRIBUTES.reduce((sum, attr) => sum + character.atributosBase[attr], 0), [character.atributosBase]);
  const bonuses = useMemo(() => {
    const result = emptyAttributes();
    character.classes.forEach((className) => {
      const entry = CLASS_BONUSES[className];
      if (entry) ATTRIBUTES.forEach((attr) => { result[attr] += entry[attr] ?? 0; });
    });
    return result;
  }, [character.classes]);
  const equipmentPenalties = useMemo(() => ({
    FOR: character.arma.forPenalty ?? 0,
    DES: (character.armadura.desPenalty ?? 0) + (character.botas.desPenalty ?? 0),
    RES: character.armadura.resPenalty ?? 0,
  }), [character.armadura, character.arma, character.botas]);
  const finalStats = useMemo(() => Object.fromEntries(ATTRIBUTES.map((attr) => [attr, character.atributosBase[attr] + bonuses[attr] - (equipmentPenalties[attr as keyof typeof equipmentPenalties] ?? 0)])) as Attributes, [character.atributosBase, bonuses, equipmentPenalties]);
  const derived = { HP: 10 + 8 * finalStats.RES, SP: 10 + 8 * finalStats.DES, MP: 10 + 8 * finalStats.INT };
  const capacity = 3 + 2 * Math.max(0, finalStats.FOR);
  const usedSpaces = character.inventory.reduce((sum, item) => sum + item.spaces, 0);
  const isPureWarrior = character.classes.length === 1 && character.classes[0] === 'Guerreiro';
  const hasMonk = character.classes.includes('Monge');
  const hasCleric = character.classes.includes('Clérigo');
  const equipmentBlocked = (slot: 'arma' | 'armadura' | 'botas') => {
    const chosen = character[slot];
    if (!chosen.name) return false;
    if (slot === 'arma' && hasMonk && !['Nunchakus', 'Manoplas de guerra'].includes(chosen.name)) return true;
    if (slot === 'arma' && hasCleric && !['Espada curta', 'Espada média', 'Punhal', 'Adaga'].includes(chosen.name)) return true;
    return false;
  };
  const classLabel = character.classes.length ? character.classes.join(' + ') : 'Sem classe';

  function updateCharacter(patch: Partial<Character>) { setCharacter((current) => ({ ...current, ...patch })); }
  function toggleClass(value: ClassName) {
    setCharacter((current) => {
      const exists = current.classes.includes(value);
      if (value === 'Mixer') return { ...current, classes: exists ? current.classes.filter((entry) => entry !== 'Mixer') : [...current.classes, 'Mixer'] };
      if (exists) return { ...current, classes: current.classes.filter((entry) => entry !== value) };
      const hasMixer = current.classes.includes('Mixer');
      return { ...current, classes: hasMixer ? [...current.classes.filter((entry) => entry !== value), value] : [value] };
    });
  }
  function changeBase(attr: Attribute, amount: number) {
    setCharacter((current) => {
      const currentValue = current.atributosBase[attr];
      const total = Object.values(current.atributosBase).reduce((sum, value) => sum + value, 0);
      if (amount > 0 && (total >= 30 || currentValue >= 30)) return current;
      if (amount < 0 && currentValue <= 0) return current;
      return { ...current, atributosBase: { ...current.atributosBase, [attr]: currentValue + amount } };
    });
  }
  function updateEquipment(slot: 'arma' | 'armadura' | 'botas', patch: Partial<Equipment>) {
    setCharacter((current) => ({ ...current, [slot]: { ...current[slot], ...patch } }));
  }
  function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draftMessage.trim();
    if (!content || sendMessage.isPending) return;
    if (!character.nome.trim()) { setErrorText('Dê um nome ao personagem antes de começar a campanha.'); return; }
    if (baseTotal !== 30) { setErrorText('Distribua os 30 pontos-base antes de abrir a cena.'); return; }
    if (!status?.configured) { setErrorText(status?.setupMessage || 'O assistente narrativo ainda não foi configurado no servidor.'); return; }
    const userMessage: NarrativeMessage = { role: 'user', content };
    const recent = [...conversation.messages, userMessage].slice(-20);
    setConversation((previous) => ({ messages: [...previous.messages, userMessage] }));
    setDraftMessage('');
    setErrorText('');
    sendMessage.mutate({
      data: {
        messages: recent,
        model: model || status.model,
        characterContext: JSON.stringify({
          personagem: { nome: character.nome, conceito: character.conceito, classes: character.classes, filosofia: character.filosofia },
          atributosBase: character.atributosBase,
          bonusClasse: bonuses,
          penalidadesEquipamento: equipmentPenalties,
          atributosFinais: finalStats,
          derivados: derived,
          equipamento: { arma: character.arma, armadura: character.armadura, botas: character.botas },
          inventario: character.inventory,
          regras: '30 pontos-base; bônus de classe somam por cima. Clérigo e Mixer: bônus não informados. Sem bônus de SORTE. Guerreiro puro ignora incompatibilidades. Clérigo: espada curta, espada média, punhal e adaga. Monge combinado: somente nunchakus e manoplas de guerra.',
        }),
      },
    }, {
      onSuccess: (response) => setConversation((previous) => ({ messages: [...previous.messages, { role: 'assistant', content: response.content }] })),
      onError: () => setErrorText('Não foi possível continuar a narrativa. Sua mensagem ficou salva neste dispositivo; tente novamente.'),
    });
  }
  function retryMessage() {
    const previousUserMessage = [...conversation.messages].reverse().find((message) => message.role === 'user');
    if (!previousUserMessage || !status?.configured) return;
    setErrorText('');
    sendMessage.mutate({
      data: {
        messages: conversation.messages.slice(-20),
        model: model || status.model,
        characterContext: JSON.stringify({ nome: character.nome, conceito: character.conceito, classes: character.classes, atributosBase: character.atributosBase, bonusClasse: bonuses, penalidadesEquipamento: equipmentPenalties, atributosFinais: finalStats, derivados: derived, equipamento: { arma: character.arma, armadura: character.armadura, botas: character.botas }, filosofia: character.filosofia, inventario: character.inventory }),
      },
    }, {
      onSuccess: (response) => setConversation((previous) => ({ messages: [...previous.messages, { role: 'assistant', content: response.content }] })),
      onError: () => setErrorText('A conexão ainda não respondeu. Confira a configuração do assistente e tente de novo.'),
    });
  }
  function addInventoryItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = inventoryDraft.trim();
    if (!name) return;
    setCharacter((current) => ({ ...current, inventory: [...current.inventory, { id: crypto.randomUUID(), name, spaces: Math.max(1, inventorySpaces) }] }));
    setInventoryDraft('');
    setInventorySpaces(1);
  }
  function clearConversation() {
    if (window.confirm('Apagar o histórico desta campanha neste dispositivo?')) setConversation({ messages: [] });
  }

  return <div className="crafty-shell paper-grain">
    <header className="topbar">
      <a className="brand" href="/" aria-label="Crafty, início" data-testid="link-home">
        <span className="brand-mark"><Anvil size={20} strokeWidth={1.8} /></span>
        <span className="brand-name">crafty<span>.</span></span>
      </a>
      <div className="topbar-center"><span className="campaign-dot" /> CADERNO DE CAMPANHA <span className="topbar-divider">/</span> <span className="topbar-light">sessão local</span></div>
      <div className="save-state" data-testid="status-save">
        <span className="save-dot" /> {savedAt ? `Salvo às ${savedAt}` : 'Salvando localmente'}
      </div>
    </header>

    <main className="workspace">
      <section className="identity-column">
        <div className="section-kicker"><span>01</span> PERSONAGEM</div>
        <div className="identity-heading">
          <h1>Quem entra<br />na história?</h1>
          <button className={`rules-trigger ${showRules ? 'active' : ''}`} onClick={() => setShowRules((value) => !value)} data-testid="button-toggle-rules" aria-label="Abrir regras da ficha"><CircleHelp size={17} /></button>
        </div>
        <div className="character-sheet">
          <div className="field-group name-field">
            <label htmlFor="char-name">Nome do personagem</label>
            <input id="char-name" data-testid="input-character-name" value={character.nome} onChange={(event) => updateCharacter({ nome: event.target.value })} placeholder="Ex.: Iara das Cinzas" maxLength={80} />
          </div>
          <div className="field-group">
            <label htmlFor="char-concept">Conceito <span>uma linha já basta</span></label>
            <textarea id="char-concept" data-testid="input-character-concept" value={character.conceito} onChange={(event) => updateCharacter({ conceito: event.target.value })} placeholder="Uma cartógrafa que conversa com ruínas." maxLength={300} rows={2} />
          </div>
          <div className="field-group">
            <div className="label-row"><label>Classes</label><span className="mini-note">Mixer combina com qualquer classe</span></div>
            <div className="class-pills" data-testid="list-classes">
              {CLASS_LIST.map((className) => {
                const selected = character.classes.includes(className);
                return <button type="button" key={className} data-testid={`button-class-${className.toLowerCase()}`} onClick={() => toggleClass(className)} className={`class-pill ${selected ? 'selected' : ''}`}>
                  {selected && <Check size={12} />} {className}
                </button>;
              })}
            </div>
            {character.classes.some((className) => !CLASS_BONUSES[className]) && <p className="class-warning" data-testid="text-class-bonus-unknown"><AlertCircle size={14} /> {character.classes.filter((className) => !CLASS_BONUSES[className]).join(' e ')}: bônus não informados.</p>}
            {hasMonk && <p className="class-warning" data-testid="text-monk-restriction"><Shield size={14} /> Monge combinado: só nunchakus e manoplas de guerra.</p>}
            {hasCleric && <p className="class-warning" data-testid="text-cleric-vow"><BookOpen size={14} /> Clérigo: armas sujeitas ao juramento e à filosofia.</p>}
          </div>
          <div className="field-group">
            <label htmlFor="philosophy">Filosofia / juramento <span>opcional, para orientar o veto do Clérigo</span></label>
            <input id="philosophy" data-testid="input-philosophy" value={character.filosofia} onChange={(event) => updateCharacter({ filosofia: event.target.value })} placeholder="O que jamais faria?" maxLength={240} />
          </div>
        </div>
        {showRules && <aside className="rule-note fade-up" data-testid="panel-rules">
          <div className="rule-note-head"><BookOpen size={16} /> Regras à vista</div>
          <p>Distribua <strong>30 pontos-base</strong> entre os seis atributos. Os bônus conhecidos da classe entram por cima. SORTE não recebe bônus de classe.</p>
          <p>Guerreiro puro ignora incompatibilidades. Clérigo segue seu juramento; Monge combinado só usa nunchakus ou manoplas de guerra.</p>
        </aside>}
        <div className="local-note"><Feather size={14} /> Sem conta. Seus dados ficam neste dispositivo.</div>
      </section>

      <section className="sheet-column">
        <div className="section-kicker"><span>02</span> FICHA &amp; REGRAS</div>
        <div className="sheet-title-row">
          <div><h2>{character.nome || 'A ficha começa aqui'}</h2><p data-testid="text-class-summary">{character.conceito || classLabel}</p></div>
          <span className="class-stamp">{classLabel}</span>
        </div>
        <div className="attribute-card">
          <div className="card-heading">
            <div><span className="overline">ATRIBUTOS</span><h3>Base e resultado</h3></div>
          <span className={`point-counter ${baseTotal === 30 ? 'complete' : ''}`} data-testid="text-base-total"><b>{baseTotal}</b> / 30 pontos-base</span>
          </div>
          <div className="stats-table-head"><span>ATR.</span><span>BASE</span><span>CLASSE</span><span>FINAL</span><span>ITEM</span></div>
          {ATTRIBUTES.map((attr) => <div className="stat-edit-row" key={attr}>
            <div className="stat-name"><span className={`stat-symbol ${attr.toLowerCase()}`}>{attr === 'FOR' ? <Flame size={14} /> : attr === 'INT' ? <BookOpen size={14} /> : attr === 'DES' ? <Activity size={14} /> : attr === 'RES' ? <Heart size={14} /> : attr === 'CAR' ? <Sparkles size={14} /> : <WandSparkles size={14} />}</span>{attr}</div>
            <div className="base-stepper">
              <button aria-label={`Diminuir ${attr}`} data-testid={`button-decrease-${attr.toLowerCase()}`} onClick={() => changeBase(attr, -1)} disabled={character.atributosBase[attr] <= 0}><Minus size={13} /></button>
              <span data-testid={`text-base-${attr.toLowerCase()}`}>{character.atributosBase[attr]}</span>
              <button aria-label={`Aumentar ${attr}`} data-testid={`button-increase-${attr.toLowerCase()}`} onClick={() => changeBase(attr, 1)} disabled={baseTotal >= 30}><Plus size={13} /></button>
            </div>
            <span className="class-bonus" data-testid={`text-bonus-${attr.toLowerCase()}`}>{bonuses[attr] ? `+${bonuses[attr]}` : '—'}</span>
            <span className="final-score" data-testid={`text-final-${attr.toLowerCase()}`}>{finalStats[attr]}</span>
            <span className="equipment-minus" data-testid={`text-penalty-${attr.toLowerCase()}`}>{equipmentPenalties[attr as keyof typeof equipmentPenalties] ? `−${equipmentPenalties[attr as keyof typeof equipmentPenalties]}` : ''}</span>
          </div>)}
          <div className="table-footnote"><span>Base distribuída</span><span>+ bônus conhecidos das classes</span><span>− penalidades do equipamento</span></div>
          {baseTotal !== 30 && <p className="points-reminder" data-testid="text-points-reminder"><CircleHelp size={13} /> Distribua mais {30 - baseTotal} {30 - baseTotal === 1 ? 'ponto' : 'pontos'} para iniciar.</p>}
        </div>
        <div className="derived-strip" data-testid="list-derived-stats">
          <div className="derived-title"><span className="overline">DERIVADOS</span><span>calculados pela ficha final</span></div>
          {(['HP', 'SP', 'MP'] as const).map((key) => <div className="derived-stat" key={key} data-testid={`text-derived-${key.toLowerCase()}`}>
            <span className="derived-icon">{key === 'HP' ? <Heart size={15} /> : key === 'SP' ? <Activity size={15} /> : <WandSparkles size={15} />}</span>
            <span><b>{key}</b><small>{key === 'HP' ? '10 + 8 × RES' : key === 'SP' ? '10 + 8 × DES' : '10 + 8 × INT'}</small></span>
            <strong>{derived[key]}</strong>
          </div>)}
          <div className="derived-stat capacity-stat" data-testid="text-carry-capacity">
            <span className="derived-icon"><Package size={15} /></span><span><b>Espaços</b><small>3 + 2 × FOR</small></span><strong>{capacity}</strong>
          </div>
        </div>
        <section className="equipment-card">
          <div className="card-heading equipment-heading"><div><span className="overline">EQUIPAMENTO</span><h3>O que carrega</h3></div><span className="equipment-rule">penalidades pertencem ao item</span></div>
          <div className="equipment-grid">
            <EquipmentSelect title="Arma" icon={<Sword size={15} />} value={character.arma} options={WEAPON_OPTIONS} testId="weapon" onChange={(patch) => updateEquipment('arma', patch)} blocked={equipmentBlocked('arma')} blockedText={hasMonk ? 'Monge combinado: apenas nunchakus e manoplas de guerra.' : 'Clérigo: respeite o juramento e as armas permitidas.'} isPureWarrior={isPureWarrior} slot="arma" />
            <EquipmentSelect title="Armadura" icon={<Shield size={15} />} value={character.armadura} options={ARMOR_OPTIONS} testId="armor" onChange={(patch) => updateEquipment('armadura', patch)} blocked={false} isPureWarrior={isPureWarrior} slot="armadura" />
            <EquipmentSelect title="Botas" icon={<ArrowUp size={15} />} value={character.botas} options={BOOTS_OPTIONS} testId="boots" onChange={(patch) => updateEquipment('botas', patch)} blocked={false} isPureWarrior={isPureWarrior} slot="botas" />
          </div>
          <p className="equipment-footnote"><CircleHelp size={14} /> Ajuste penalidades do equipamento abaixo somente quando a regra do item se aplicar. Nenhuma penalidade é presumida.</p>
          {isPureWarrior && <p className="warrior-note" data-testid="text-warrior-exception"><Check size={14} /> Guerreiro puro: incompatibilidades ignoradas; pode usar qualquer arma e armadura.</p>}
        </section>
        <section className="inventory-card">
          <div className="inventory-header">
            <div><span className="overline">INVENTÁRIO</span><h3>Bolsa de viagem</h3></div>
            <span className="capacity-count" data-testid="text-inventory-count"><b>{usedSpaces}</b> / {capacity} espaços</span>
          </div>
          <form className="inventory-form" onSubmit={addInventoryItem}>
            <input value={inventoryDraft} onChange={(event) => setInventoryDraft(event.target.value)} placeholder="Adicionar um item..." aria-label="Nome do item" data-testid="input-inventory-item" />
            <label className="spaces-input"><span>espaços</span><input type="number" min="1" value={inventorySpaces} onChange={(event) => setInventorySpaces(Number(event.target.value))} aria-label="Espaços do item" data-testid="input-inventory-spaces" /></label>
            <button className="add-item-button" type="submit" data-testid="button-add-inventory" aria-label="Adicionar ao inventário"><Plus size={17} /></button>
          </form>
          {character.inventory.length ? <ul className="inventory-list" data-testid="list-inventory">
            {character.inventory.map((item) => <li key={item.id} data-testid={`row-inventory-${item.id}`}><Package size={14} /><span>{item.name}</span><small>{item.spaces} {item.spaces === 1 ? 'espaço' : 'espaços'}</small><button onClick={() => updateCharacter({ inventory: character.inventory.filter((entry) => entry.id !== item.id) })} aria-label={`Remover ${item.name}`} data-testid={`button-remove-inventory-${item.id}`}><Trash2 size={14} /></button></li>)}
          </ul> : <div className="inventory-empty" data-testid="text-inventory-empty">A bolsa está leve. Adicione o que vai com você.</div>}
        </section>
      </section>

      <section className="story-column">
        <div className="story-head">
          <div><div className="section-kicker"><span>03</span> A NARRATIVA</div><h2>Ao redor da mesa</h2><p>Você decide. O mundo responde.</p></div>
          <button className="settings-button" onClick={() => setShowAssistantSettings((value) => !value)} data-testid="button-assistant-settings" aria-label="Configuração do assistente"><Settings2 size={17} /></button>
        </div>
        {showAssistantSettings && <div className="assistant-settings fade-up" data-testid="panel-assistant-settings">
          <div className="settings-title"><WandSparkles size={15} /> Assistente narrativo</div>
          {statusQuery.isLoading ? <div className="status-loading"><span className="skeleton-bar" /> Verificando configuração…</div> :
            statusQuery.isError ? <div className="status-error" data-testid="status-assistant-error"><AlertCircle size={15} /> Não foi possível consultar a configuração do servidor.</div> :
            status?.configured ? <div className="status-ready" data-testid="status-assistant-ready"><span className="ready-dot" /> Configurado <small>{status.provider}</small></div> :
            <div className="status-missing" data-testid="status-assistant-missing"><AlertCircle size={15} /><span>{status?.setupMessage || 'O servidor ainda não informou um provedor de IA configurado.'}</span></div>}
          {status?.configured && <label className="model-picker">Modelo
            <select value={model || status.model} onChange={(event) => setModel(event.target.value)} data-testid="select-ai-model">
              {[...new Set([status.model, ...status.supportedModels])].map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>}
          <p className="privacy-note"><Shield size={13} /> Chaves e chamadas de IA ficam no servidor. Histórico salvo só neste dispositivo.</p>
        </div>}
        <div className="conversation-toolbar">
          <div className="chapter-label"><span className="chapter-mark">I</span><span>CAPÍTULO I<small>{conversation.messages.length ? ' · em andamento' : ' · esperando a primeira escolha'}</small></span></div>
          {conversation.messages.length > 0 && <button className="clear-chat" onClick={clearConversation} data-testid="button-clear-conversation"><Trash2 size={13} /> limpar</button>}
        </div>
        <div className="message-stream scrollbar-thin" data-testid="list-messages">
          {!conversation.messages.length && !sendMessage.isPending && <div className="story-empty" data-testid="empty-conversation">
            <div className="empty-emblem"><BookOpen size={27} strokeWidth={1.3} /></div>
            <span className="empty-overline">TODA JORNADA COMEÇA COM UMA ESCOLHA</span>
            <h3>O mapa ainda<br />está em branco.</h3>
            <p>Apresente seu personagem, diga onde começa ou faça uma pergunta sobre o mundo.</p>
            <button className="suggestion-prompt" onClick={() => setDraftMessage('Quero começar uma aventura. O que vejo ao meu redor?')} data-testid="button-prompt-start"><Sparkles size={14} /> Quero começar uma aventura</button>
          </div>}
          {conversation.messages.map((message, index) => <article className={`message ${message.role === 'user' ? 'player-message' : 'narrator-message'}`} key={`${index}-${message.role}`} data-testid={`message-${message.role}-${index}`}>
            {message.role === 'assistant' && <div className="narrator-avatar"><Feather size={15} /></div>}
            <div className="message-body">
              <div className="message-meta">{message.role === 'user' ? character.nome || 'Você' : 'Crafty'} <span>{message.role === 'user' ? 'PERSONAGEM' : 'NARRADOR'}</span></div>
              <p>{message.content}</p>
            </div>
          </article>)}
          {sendMessage.isPending && <div className="message narrator-message pending-message" data-testid="status-narrative-loading"><div className="narrator-avatar"><Feather size={15} /></div><div className="message-body"><div className="message-meta">Crafty <span>NARRADOR</span></div><div className="typing-lines"><i /><i /><i /></div><small>O mundo está tomando forma…</small></div></div>}
          <div ref={messagesEndRef} />
        </div>
        {errorText && <div className="chat-error" role="alert" data-testid="status-chat-error"><AlertCircle size={15} /><span>{errorText}</span><button onClick={retryMessage} data-testid="button-retry-message">Tentar novamente</button></div>}
        {!status?.configured && !statusQuery.isLoading && <div className="config-inline" data-testid="text-config-notice"><AlertCircle size={14} /><span>{status?.setupMessage || 'Assistente sem configuração no servidor.'}</span><button onClick={() => setShowAssistantSettings(true)} data-testid="button-open-assistant-settings">Ver configuração</button></div>}
        <form className="composer" onSubmit={submitMessage}>
          <textarea value={draftMessage} onChange={(event) => setDraftMessage(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder={character.nome ? `O que ${character.nome} faz?` : 'Crie seu personagem para começar…'} maxLength={4000} rows={2} disabled={!character.nome.trim() || baseTotal !== 30 || sendMessage.isPending || !status?.configured} data-testid="input-narrative-message" />
          <div className="composer-foot"><span><Clock3 size={12} /> Enter para enviar · Shift + Enter para quebrar linha</span><button type="submit" disabled={!draftMessage.trim() || !character.nome.trim() || baseTotal !== 30 || sendMessage.isPending || !status?.configured} data-testid="button-send-message" aria-label="Enviar para o narrador"><Send size={16} /></button></div>
        </form>
        <div className="story-footnote"><Sparkles size={13} /> Um companheiro de campanha, não uma resposta pronta.</div>
      </section>
    </main>
    <footer className="mobile-footer"><span>CRAFTY · CADERNO LOCAL</span><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} data-testid="button-back-to-top">voltar ao início <ArrowDown size={13} /></button></footer>
  </div>;
}

function EquipmentSelect({ title, icon, value, options, testId, onChange, blocked, blockedText, isPureWarrior, slot }: {
  title: string; icon: ReactNode; value: Equipment; options: string[]; testId: string;
  onChange: (patch: Partial<Equipment>) => void; blocked: boolean; blockedText?: string;
  isPureWarrior: boolean; slot: 'arma' | 'armadura' | 'botas';
}) {
  const isHeavy = value.heavy ?? value.name.toLowerCase().includes('pesada');
  return <div className={`equipment-slot ${blocked ? 'is-blocked' : ''}`} data-testid={`card-equipment-${testId}`}>
    <div className="equipment-label">{icon}<span>{title}</span></div>
    <select value={value.name} onChange={(event) => onChange({ name: event.target.value })} data-testid={`select-equipment-${testId}`}>
      <option value="">Escolher item</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
    {blocked && <div className="equipment-warning" data-testid={`text-equipment-warning-${testId}`}><AlertCircle size={12} /> {blockedText}</div>}
    {slot !== 'arma' && value.name && <label className="heavy-toggle"><input type="checkbox" checked={isHeavy} onChange={(event) => onChange({ heavy: event.target.checked })} data-testid={`checkbox-heavy-${testId}`} /> Item pesado <small>{isPureWarrior && slot === 'armadura' ? 'sem exceção de precisão para Guerreiro puro' : 'pode reduzir DES; armadura pesada reduz precisão de não-Guerreiro puro'}</small></label>}
    {slot === 'armadura' && value.name && <PenaltyInput label="Redução de RES deste item" value={value.resPenalty ?? 0} onChange={(number) => onChange({ resPenalty: number })} testId="armor-res" />}
    {slot === 'arma' && value.name && <PenaltyInput label="Redução de FOR deste item" value={value.forPenalty ?? 0} onChange={(number) => onChange({ forPenalty: number })} testId="weapon-for" />}
    {slot === 'botas' && value.name && <PenaltyInput label="Redução de DES deste item" value={value.desPenalty ?? 0} onChange={(number) => onChange({ desPenalty: number })} testId="boots-des" />}
    {slot === 'armadura' && value.name && <PenaltyInput label="Redução de DES deste item" value={value.desPenalty ?? 0} onChange={(number) => onChange({ desPenalty: number })} testId="armor-des" />}
  </div>;
}

function PenaltyInput({ label, value, onChange, testId }: { label: string; value: number; onChange: (value: number) => void; testId: string }) {
  return <label className="penalty-input">{label}<input type="number" min="0" value={value} onChange={(event) => onChange(Math.max(0, Number(event.target.value)))} data-testid={`input-penalty-${testId}`} /></label>;
}

export default CraftyPage;
