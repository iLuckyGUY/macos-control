#!/usr/bin/env node
/**
 * macOS Control MCP Server
 * Full access: shell commands, files, Docker, system info
 *
 * Author: LuckyGUY + Claude
 * Location: /Users/iHome/Developer/mcp/macos-control/src/index.js
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import {
  readFileSync, writeFileSync, existsSync,
  readdirSync, mkdirSync, statSync, unlinkSync, renameSync
} from 'fs';
import { join, dirname } from 'path';

const execAsync = promisify(exec);

const CONFIG = {
  defaultCwd: process.env.DEFAULT_CWD || '/Users/iHome',
  maxOutputSize: 50000,
  timeout: 60000,
};

const server = new Server(
  { name: 'macos-control', version: '2.0.0' },
  { capabilities: { tools: {} } }
);

// ─── TOOLS DEFINITION ────────────────────────────────────────────────────────

const TOOLS = [
  {
    name: 'run_command',
    description: 'Execute any shell command on macOS. Full bash access.',
    inputSchema: {
      type: 'object',
      properties: {
        command: { type: 'string', description: 'Shell command to execute' },
        cwd: { type: 'string', description: 'Working directory (default: /Users/iHome)' },
        timeout: { type: 'number', description: 'Timeout in ms (default: 60000)' }
      },
      required: ['command']
    }
  },
  {
    name: 'read_file',
    description: 'Read file contents',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Absolute or relative file path' }
      },
      required: ['path']
    }
  },
  {
    name: 'write_file',
    description: 'Write or overwrite file contents',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path' },
        content: { type: 'string', description: 'File content' },
        createDirs: { type: 'boolean', description: 'Create parent directories if missing', default: true }
      },
      required: ['path', 'content']
    }
  },
  {
    name: 'list_dir',
    description: 'List directory contents',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Directory path' },
        showHidden: { type: 'boolean', description: 'Show hidden files', default: false }
      },
      required: ['path']
    }
  },
  {
    name: 'file_exists',
    description: 'Check if file or directory exists',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string' }
      },
      required: ['path']
    }
  },
  {
    name: 'delete_file',
    description: 'Delete a file',
    inputSchema: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'File path to delete' }
      },
      required: ['path']
    }
  },
  {
    name: 'move_file',
    description: 'Move or rename a file',
    inputSchema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'Source path' },
        to: { type: 'string', description: 'Destination path' }
      },
      required: ['from', 'to']
    }
  },
  {
    name: 'docker_command',
    description: 'Execute docker or docker compose commands',
    inputSchema: {
      type: 'object',
      properties: {
        command: { type: 'string', description: 'Docker command, e.g. "ps -a", "restart nginx", "compose up -d"' },
        cwd: { type: 'string', description: 'Working directory for docker compose' }
      },
      required: ['command']
    }
  },
  {
    name: 'system_info',
    description: 'Get macOS system information: CPU, memory, disk, uptime',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'applescript',
    description: 'Run AppleScript for GUI automation (open apps, notifications, etc)',
    inputSchema: {
      type: 'object',
      properties: {
        script: { type: 'string', description: 'AppleScript code to execute' }
      },
      required: ['script']
    }
  }
];

// ─── HANDLERS ────────────────────────────────────────────────────────────────

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // ── run_command ──
    if (name === 'run_command') {
      const { stdout, stderr } = await execAsync(args.command, {
        cwd: args.cwd || CONFIG.defaultCwd,
        timeout: args.timeout || CONFIG.timeout,
        maxBuffer: CONFIG.maxOutputSize,
        env: { ...process.env, PATH: '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin' }
      });
      const output = [stdout, stderr].filter(Boolean).join('\n').trim();
      return { content: [{ type: 'text', text: output || '(no output)' }] };
    }

    // ── read_file ──
    if (name === 'read_file') {
      const content = readFileSync(args.path, 'utf-8');
      return { content: [{ type: 'text', text: content }] };
    }

    // ── write_file ──
    if (name === 'write_file') {
      if (args.createDirs !== false) {
        mkdirSync(dirname(args.path), { recursive: true });
      }
      writeFileSync(args.path, args.content, 'utf-8');
      return { content: [{ type: 'text', text: `✅ Written: ${args.path}` }] };
    }

    // ── list_dir ──
    if (name === 'list_dir') {
      const entries = readdirSync(args.path, { withFileTypes: true });
      const filtered = args.showHidden
        ? entries
        : entries.filter(e => !e.name.startsWith('.'));

      const list = filtered.map(e => {
        const fullPath = join(args.path, e.name);
        try {
          const stat = statSync(fullPath);
          const size = e.isFile() ? ` (${(stat.size / 1024).toFixed(1)}kb)` : '';
          return `${e.isDirectory() ? '📁' : '📄'} ${e.name}${size}`;
        } catch {
          return `${e.isDirectory() ? '📁' : '📄'} ${e.name}`;
        }
      });

      return { content: [{ type: 'text', text: list.join('\n') || '(empty)' }] };
    }

    // ── file_exists ──
    if (name === 'file_exists') {
      const exists = existsSync(args.path);
      return { content: [{ type: 'text', text: exists ? `✅ Exists: ${args.path}` : `❌ Not found: ${args.path}` }] };
    }

    // ── delete_file ──
    if (name === 'delete_file') {
      unlinkSync(args.path);
      return { content: [{ type: 'text', text: `✅ Deleted: ${args.path}` }] };
    }

    // ── move_file ──
    if (name === 'move_file') {
      mkdirSync(dirname(args.to), { recursive: true });
      renameSync(args.from, args.to);
      return { content: [{ type: 'text', text: `✅ Moved: ${args.from} → ${args.to}` }] };
    }

    // ── docker_command ──
    if (name === 'docker_command') {
      const cmd = args.command.startsWith('compose')
        ? `docker ${args.command}`
        : args.command.startsWith('docker')
          ? args.command
          : `docker ${args.command}`;

      const { stdout, stderr } = await execAsync(cmd, {
        cwd: args.cwd || CONFIG.defaultCwd,
        timeout: CONFIG.timeout,
        maxBuffer: CONFIG.maxOutputSize,
        env: { ...process.env, PATH: '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin' }
      });
      const output = [stdout, stderr].filter(Boolean).join('\n').trim();
      return { content: [{ type: 'text', text: output || '(no output)' }] };
    }

    // ── system_info ──
    if (name === 'system_info') {
      const [uptime, memory, disk, cpu] = await Promise.all([
        execAsync('uptime').then(r => r.stdout.trim()),
        execAsync('vm_stat | head -5').then(r => r.stdout.trim()),
        execAsync('df -h /').then(r => r.stdout.trim()),
        execAsync('sysctl -n machdep.cpu.brand_string').then(r => r.stdout.trim()),
      ]);
      return {
        content: [{
          type: 'text',
          text: `CPU: ${cpu}\nUptime: ${uptime}\n\nMemory:\n${memory}\n\nDisk:\n${disk}`
        }]
      };
    }

    // ── applescript ──
    if (name === 'applescript') {
      const { stdout } = await execAsync(
        `osascript -e '${args.script.replace(/'/g, "'\"'\"'")}'`,
        { timeout: CONFIG.timeout }
      );
      return { content: [{ type: 'text', text: stdout.trim() || '✅ Done' }] };
    }

    throw new Error(`Unknown tool: ${name}`);

  } catch (error) {
    return {
      content: [{ type: 'text', text: `❌ ${error.message}` }],
      isError: true
    };
  }
});

// ─── START ───────────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('🍎 macOS Control MCP Server v2.0 running');
