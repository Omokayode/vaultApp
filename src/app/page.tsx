'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Copy, Edit, Trash2, Plus, Download, Upload, Search, Terminal, Link2, FileCode, Star, ExternalLink, Clipboard, Send, Save, X } from 'lucide-react';

type ItemType = 'command' | 'link' | 'script';

interface Clip {
  _id: string;
  content: string;
  source?: string;
  createdAt: string;
  expiresAt: string;
}

const isSafeUrl = (url: string) => /^https?:\/\//i.test(url.trim());

const ago = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

interface Item {
  _id: string;
  type: ItemType;
  title: string;
  content: string;
  description?: string;
  tags: string[];
  language?: string;
  favorite?: boolean;
}

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<ItemType | ''>('');
  const [favoriteFilter, setFavoriteFilter] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    type: 'command' as ItemType,
    title: '',
    content: '',
    description: '',
    tags: '',
    language: '',
    favorite: false,
  });
  const [status, setStatus] = useState<{
    message: string;
    type: 'success' | 'error' | '';
  }>({ message: '', type: '' });

  const showStatus = (message: string, type: 'success' | 'error') => {
    setStatus({ message, type });
    setTimeout(() => setStatus({ message: '', type: '' }), 3000);
  };

  // ---- Clipboard (shared across machines; clips expire after 7 days unless saved to the vault)
  const [clips, setClips] = useState<Clip[]>([]);
  const [clipText, setClipText] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const fetchClips = useCallback(async () => {
    try {
      const res = await fetch('/api/clip?list=20', { cache: 'no-store' });
      if (res.ok) setClips(await res.json());
    } catch { /* offline: keep the last list */ }
  }, []);

  useEffect(() => {
    fetchClips();
    const t = setInterval(fetchClips, 10000);
    const onFocus = () => fetchClips();
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus); };
  }, [fetchClips]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sendClip = async (text: string) => {
    if (!text.trim()) return showStatus('Nothing to send', 'error');
    try {
      const res = await fetch('/api/clip', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Clip-Source': 'web' },
        body: text,
      });
      if (!res.ok) throw new Error((await res.json()).error || 'Could not send clip');
      setClipText('');
      showStatus('Clip sent', 'success');
      fetchClips();
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  };

  const pasteAndSend = async () => {
    try {
      const text = await navigator.clipboard.readText();
      await sendClip(text);
    } catch {
      showStatus('This browser blocked clipboard reading — paste into the box instead', 'error');
    }
  };

  const deleteClip = async (id: string) => {
    try {
      const res = await fetch(`/api/clip/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Could not delete clip');
      fetchClips();
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  };

  const saveClipToVault = (clip: Clip) => {
    const firstLine = clip.content.trim().split('\n')[0].slice(0, 60);
    setIsEditing(false);
    setCurrentId(null);
    setFormData({
      type: isSafeUrl(clip.content) && !clip.content.trim().includes('\n') ? 'link' : 'command',
      title: firstLine,
      content: clip.content,
      description: '',
      tags: '',
      language: '',
      favorite: false,
    });
    showStatus('Check the form on the right, then Save', 'success');
  };

  const fetchItems = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (tagFilter) params.append('tag', tagFilter);
      if (typeFilter) params.append('type', typeFilter);
      if (favoriteFilter) params.append('favorite', 'true');

      const res = await fetch(`/api/items?${params}`);
      if (!res.ok) throw new Error('Failed to fetch items');
      const data = await res.json();
      setItems(data);
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  }, [searchQuery, tagFilter, typeFilter, favoriteFilter]);

  const fetchTags = async () => {
    try {
      const res = await fetch('/api/tags');
      if (!res.ok) throw new Error('Failed to fetch tags');
      const data = await res.json();
      setAllTags(data);
    } catch (error: any) {
      console.error('Failed to fetch tags:', error);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    fetchTags();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.content.trim()) {
      showStatus('Content cannot be empty', 'error');
      return;
    }

    const tags = formData.tags.split(',').map(t => t.trim()).filter(Boolean);
    const body = {
      type: formData.type,
      title: formData.title.trim() || '(no title)',
      content: formData.content.trim(),
      description: formData.description.trim() || undefined,
      tags,
      language: formData.language.trim() || undefined,
      favorite: formData.favorite,
    };

    try {
      const url = currentId ? `/api/items/${currentId}` : '/api/items';
      const method = currentId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error('Failed to save item');

      showStatus(currentId ? 'Item updated' : 'Item added', 'success');
      handleClear();
      fetchItems();
      fetchTags();
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  };

  const handleEdit = (item: Item) => {
    setIsEditing(true);
    setCurrentId(item._id);
    setFormData({
      type: item.type,
      title: item.title,
      content: item.content,
      description: item.description || '',
      tags: item.tags.join(', '),
      language: item.language || '',
      favorite: item.favorite || false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this item?')) return;

    try {
      const res = await fetch(`/api/items/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete item');

      showStatus('Item deleted', 'success');
      if (currentId === id) handleClear();
      fetchItems();
      fetchTags();
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  };

  const toggleFavorite = async (item: Item) => {
    try {
      const res = await fetch(`/api/items/${item._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, favorite: !item.favorite }),
      });

      if (!res.ok) throw new Error('Failed to update favorite');
      fetchItems();
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  };

  const handleClear = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData({
      type: 'command',
      title: '',
      content: '',
      description: '',
      tags: '',
      language: '',
      favorite: false,
    });
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showStatus('Copied to clipboard', 'success');
    } catch (error) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      showStatus('Copied to clipboard', 'success');
    }
  };

  const handleOpenLink = (url: string) => {
    if (!isSafeUrl(url)) return showStatus('Only http(s) links can be opened', 'error');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleExport = async () => {
    try {
      const res = await fetch('/api/export');
      if (!res.ok) throw new Error('Export failed');
      
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vault-export.json';
      a.click();
      URL.revokeObjectURL(url);
      
      showStatus('Items exported', 'success');
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      
      if (!Array.isArray(parsed)) {
        throw new Error('JSON must be an array');
      }

      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });

      if (!res.ok) throw new Error('Import failed');
      
      const result = await res.json();
      showStatus(result.message, 'success');
      fetchItems();
      fetchTags();
    } catch (error: any) {
      showStatus('Import failed: ' + error.message, 'error');
    }

    e.target.value = '';
  };

  const getTypeIcon = (type: ItemType) => {
    switch (type) {
      case 'command': return <Terminal className="w-4 h-4" />;
      case 'link': return <Link2 className="w-4 h-4" />;
      case 'script': return <FileCode className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: ItemType) => {
    switch (type) {
      case 'command': return 'text-blue-400';
      case 'link': return 'text-green-400';
      case 'script': return 'text-purple-400';
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900 text-gray-100 p-2 sm:p-5 overflow-x-hidden">
      <div className="max-w-7xl mx-auto bg-white/5 rounded-xl p-3 sm:p-6 min-w-0">
        <header className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold">Vault</h1>
            <p className="text-gray-400 text-sm">Clipboard across machines • Commands • Links • Scripts</p>
          </div>
          <div className="text-sm text-gray-400">Terminal: <code className="bg-slate-800 px-1 rounded">echo hi | clip</code> · <code className="bg-slate-800 px-1 rounded">clip</code></div>
        </header>

        {status.message && (
          <div className={`p-3 rounded-lg mb-4 ${
            status.type === 'error' 
              ? 'bg-red-500/10 text-red-300 border border-red-500/20' 
              : 'bg-green-500/10 text-green-300 border border-green-500/20'
          }`}>
            {status.message}
          </div>
        )}

        <section className="bg-white/5 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between flex-wrap gap-x-4 gap-y-1 mb-3">
            <strong className="flex items-center gap-2"><Clipboard className="w-4 h-4" /> Clipboard</strong>
            <span className="text-xs text-gray-400">clips disappear after 7 days — save the ones to keep</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 mb-3">
            <textarea
              rows={2}
              placeholder="Paste text here, then Send (Ctrl/Cmd+Enter)"
              value={clipText}
              onChange={(e) => setClipText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); sendClip(clipText); } }}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex sm:flex-col gap-2">
              <button onClick={() => sendClip(clipText)}
                className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2">
                <Send className="w-4 h-4" /> Send
              </button>
              <button onClick={pasteAndSend}
                className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-gray-300 px-4 py-2 rounded-lg text-sm flex items-center justify-center gap-2"
                title="Read this device's clipboard and send it">
                <Clipboard className="w-4 h-4" /> Paste &amp; send
              </button>
            </div>
          </div>
          {clips.length > 0 && (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {clips.map((clip, i) => (
                <div key={clip._id} className={`rounded-lg p-2 flex gap-2 items-start ${i === 0 ? 'bg-blue-500/10 border border-blue-500/30' : 'bg-slate-800/50'}`}>
                  <pre className="flex-1 min-w-0 text-xs font-mono whitespace-pre-wrap break-all max-h-24 overflow-hidden">{clip.content}</pre>
                  <span className="text-[11px] text-gray-400 whitespace-nowrap pt-1">{clip.source || 'web'} · {ago(clip.createdAt)}</span>
                  <button onClick={() => handleCopy(clip.content)} title="Copy"
                    className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md text-gray-200"><Copy className="w-4 h-4" /></button>
                  <button onClick={() => saveClipToVault(clip)} title="Save to vault"
                    className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md text-gray-200"><Save className="w-4 h-4" /></button>
                  <button onClick={() => deleteClip(clip._id)} title="Delete clip"
                    className="p-1.5 bg-red-900/50 hover:bg-red-900/70 rounded-md text-red-300"><X className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap gap-2 mb-6">
          <div className="relative flex-1 basis-full sm:basis-auto min-w-0 sm:min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              ref={searchRef}
              type="search"
              placeholder="Search…  ( / )"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-10 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ItemType | '')}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">— all types —</option>
            <option value="command">Commands</option>
            <option value="link">Links</option>
            <option value="script">Scripts</option>
          </select>
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">— all tags —</option>
            {allTags.map(tag => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
          <button
            onClick={() => setFavoriteFilter(!favoriteFilter)}
            className={`px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors ${
              favoriteFilter 
                ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' 
                : 'bg-slate-800 border border-slate-700 text-gray-300'
            }`}
          >
            <Star className={`w-4 h-4 ${favoriteFilter ? 'fill-yellow-300' : ''}`} />
            Favorites
          </button>
          <button
            onClick={() => handleClear()}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
          <button
            onClick={handleExport}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-gray-300 px-4 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <label className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-gray-300 px-4 py-2 rounded-lg text-sm flex items-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            Import
            <input
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-4 items-start">
          <div className="bg-white/5 rounded-lg p-4 min-w-0">
            <div className="flex justify-between items-center mb-4">
              <strong>Items</strong>
              <span className="text-sm text-gray-400">{items.length} items</span>
            </div>

            <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-2">
              {items.map((item) => (
                <div
                  key={item._id}
                  className="bg-slate-800/50 rounded-lg p-3 flex gap-3 hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={getTypeColor(item.type)}>
                        {getTypeIcon(item.type)}
                      </span>
                      <div className="font-bold text-sm flex-1">{item.title}</div>
                      {item.favorite && (
                        <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                      )}
                    </div>
                    
                    {item.description && (
                      <div className="text-xs text-gray-400 mb-2">{item.description}</div>
                    )}

                    {item.type === 'link' && isSafeUrl(item.content) ? (
                      <div className="bg-slate-900/80 rounded-md p-2 text-xs flex items-center gap-2">
                        <a 
                          href={item.content}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-400 hover:text-blue-300 underline flex-1 min-w-0 truncate"
                        >
                          {item.content}
                        </a>
                        <ExternalLink className="w-3 h-3 text-gray-400 flex-shrink-0" />
                      </div>
                    ) : (
                      <pre className="bg-slate-900/80 rounded-md p-2 text-xs overflow-x-auto whitespace-pre-wrap break-words font-mono">
                        {item.content}
                      </pre>
                    )}

                    {item.language && (
                      <div className="mt-2 text-xs text-gray-500">
                        Language: <span className="text-purple-400">{item.language}</span>
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap gap-2">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-xs text-blue-400 font-semibold"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 self-start">
                    {item.type === 'link' ? (
                      <button
                        onClick={() => handleOpenLink(item.content)}
                        className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-gray-300 hover:text-white transition-colors"
                        title="Open link"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleCopy(item.content)}
                        className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-gray-300 hover:text-white transition-colors"
                        title="Copy"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => toggleFavorite(item)}
                      className={`p-2 rounded-lg transition-colors ${
                        item.favorite
                          ? 'bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30'
                          : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
                      }`}
                      title="Toggle favorite"
                    >
                      <Star className={`w-4 h-4 ${item.favorite ? 'fill-yellow-300' : ''}`} />
                    </button>
                    <button
                      onClick={() => handleEdit(item)}
                      className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-gray-300 hover:text-white transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item._id)}
                      className="p-2 bg-red-900/50 hover:bg-red-900/70 rounded-lg text-red-400 hover:text-red-300 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white/5 rounded-lg p-4 min-w-0 lg:sticky lg:top-4">
            <div className="mb-4 font-bold">
              {isEditing ? 'Edit item' : 'Add item'}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 block mb-1">Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as ItemType })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="command">Command</option>
                  <option value="link">Link</option>
                  <option value="script">Script</option>
                </select>
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Title</label>
                <input
                  type="text"
                  placeholder="Short title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Description (optional)</label>
                <input
                  type="text"
                  placeholder="Brief description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  placeholder="openfoam, bash, cluster"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {formData.type === 'script' && (
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Language (optional)</label>
                  <input
                    type="text"
                    placeholder="bash, python, javascript..."
                    value={formData.language}
                    onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="text-sm text-gray-400 block mb-1">
                  {formData.type === 'link' ? 'URL' : 'Content'}
                </label>
                <textarea
                  rows={formData.type === 'link' ? 2 : 8}
                  placeholder={
                    formData.type === 'link' 
                      ? 'https://example.com' 
                      : formData.type === 'script'
                      ? 'Full script code'
                      : 'Full shell command'
                  }
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="favorite"
                  checked={formData.favorite}
                  onChange={(e) => setFormData({ ...formData, favorite: e.target.checked })}
                  className="w-4 h-4 rounded bg-slate-800 border-slate-700"
                />
                <label htmlFor="favorite" className="text-sm text-gray-400 cursor-pointer">
                  Mark as favorite
                </label>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-gray-300 px-4 py-2 rounded-lg text-sm transition-colors"
                >
                  Clear
                </button>
              </div>
            </form>
          </div>
        </div>

        <footer className="mt-6 text-sm text-gray-400 text-center">
          Shortcuts: <kbd className="bg-slate-800 px-2 py-1 rounded">/</kbd> search · <kbd className="bg-slate-800 px-2 py-1 rounded">Ctrl/Cmd+Enter</kbd> send clip
        </footer>
      </div>
    </main>
  );
}