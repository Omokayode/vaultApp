'use client';

import { useState, useEffect, useCallback } from 'react';
import { Copy, Edit, Trash2, Plus, Download, Upload, Search } from 'lucide-react';

interface Command {
  _id: string;
  title: string;
  command: string;
  tags: string[];
}

export default function Home() {
  const [commands, setCommands] = useState<Command[]>([]);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    command: '',
    tags: '',
  });
  const [status, setStatus] = useState<{
    message: string;
    type: 'success' | 'error' | '';
  }>({ message: '', type: '' });

  const showStatus = (message: string, type: 'success' | 'error') => {
    setStatus({ message, type });
    setTimeout(() => setStatus({ message: '', type: '' }), 3000);
  };

  const fetchCommands = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (tagFilter) params.append('tag', tagFilter);

      const res = await fetch(`/api/commands?${params}`);
      if (!res.ok) throw new Error('Failed to fetch commands');
      const data = await res.json();
      setCommands(data);
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  }, [searchQuery, tagFilter]);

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
    fetchCommands();
  }, [fetchCommands]);

  useEffect(() => {
    fetchTags();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.command.trim()) {
      showStatus('Command cannot be empty', 'error');
      return;
    }

    const tags = formData.tags.split(',').map(t => t.trim()).filter(Boolean);
    const body = {
      title: formData.title.trim() || '(no title)',
      command: formData.command.trim(),
      tags,
    };

    try {
      const url = currentId ? `/api/commands/${currentId}` : '/api/commands';
      const method = currentId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error('Failed to save command');

      showStatus(currentId ? 'Command updated' : 'Command added', 'success');
      handleClear();
      fetchCommands();
      fetchTags();
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  };

  const handleEdit = (cmd: Command) => {
    setIsEditing(true);
    setCurrentId(cmd._id);
    setFormData({
      title: cmd.title,
      command: cmd.command,
      tags: cmd.tags.join(', '),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this command?')) return;

    try {
      const res = await fetch(`/api/commands/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete command');

      showStatus('Command deleted', 'success');
      if (currentId === id) handleClear();
      fetchCommands();
      fetchTags();
    } catch (error: any) {
      showStatus(error.message, 'error');
    }
  };

  const handleClear = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData({ title: '', command: '', tags: '' });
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

  const handleExport = async () => {
    try {
      const res = await fetch('/api/export');
      if (!res.ok) throw new Error('Export failed');
      
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'commands.json';
      a.click();
      URL.revokeObjectURL(url);
      
      showStatus('Commands exported', 'success');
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
      fetchCommands();
      fetchTags();
    } catch (error: any) {
      showStatus('Import failed: ' + error.message, 'error');
    }

    e.target.value = '';
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900 text-gray-100 p-5">
      <div className="max-w-6xl mx-auto bg-white/5 rounded-xl p-6">
        <header className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold">Command Vault</h1>
            <p className="text-gray-400 text-sm">MongoDB-backed command storage</p>
          </div>
          <div className="text-sm text-gray-400">Next.js • TypeScript</div>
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

        <div className="flex flex-wrap gap-2 mb-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              placeholder="Search commands..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-10 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">— filter by tag —</option>
            {allTags.map(tag => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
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

        <div className="grid lg:grid-cols-[1fr_400px] gap-4">
          <div className="bg-white/5 rounded-lg p-4">
            <div className="flex justify-between items-center mb-4">
              <strong>Commands</strong>
              <span className="text-sm text-gray-400">{commands.length} commands</span>
            </div>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
              {commands.map((cmd) => (
                <div
                  key={cmd._id}
                  className="bg-slate-800/50 rounded-lg p-3 flex gap-3 hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm mb-2">{cmd.title}</div>
                    <pre className="bg-slate-900/80 rounded-md p-2 text-xs overflow-x-auto whitespace-pre-wrap font-mono">
                      {cmd.command}
                    </pre>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {cmd.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-xs text-blue-400 font-semibold"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleCopy(cmd.command)}
                      className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-gray-300 hover:text-white transition-colors"
                      title="Copy command"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleEdit(cmd)}
                      className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-gray-300 hover:text-white transition-colors"
                      title="Edit command"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(cmd._id)}
                      className="p-2 bg-red-900/50 hover:bg-red-900/70 rounded-lg text-red-400 hover:text-red-300 transition-colors"
                      title="Delete command"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white/5 rounded-lg p-4">
            <div className="mb-4 font-bold">
              {isEditing ? 'Edit command' : 'Add command'}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                <label className="text-sm text-gray-400 block mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  placeholder="openfoam, bash, cluster"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 block mb-1">Command</label>
                <textarea
                  rows={8}
                  placeholder="Full shell command"
                  value={formData.command}
                  onChange={(e) => setFormData({ ...formData, command: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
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
          Shortcuts: <kbd className="bg-slate-800 px-2 py-1 rounded">Ctrl/Cmd+F</kbd> focus search
        </footer>
      </div>
    </main>
  );
}

