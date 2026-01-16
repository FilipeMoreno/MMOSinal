# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MMOSinal is a desktop application for managing school bell systems, built with Electron + React + TypeScript. It replaces manual tape-based systems with a modern, programmable solution.

## Development Commands

```bash
# Development (runs both Vite and Electron in dev mode)
npm run dev

# Build for production
npm run build

# Build components separately
npm run build:renderer  # React frontend
npm run build:main      # Electron main process

# Clean build files
npm run clean
```

## Architecture

### Core Technologies
- **Frontend**: React + TypeScript + shadcn/ui + Tailwind CSS
- **Desktop**: Electron
- **Database**: SQLite (better-sqlite3)
- **Audio**: Howler.js (to be implemented)
- **Scheduling**: node-cron (to be implemented)

### Project Structure
```
src/
├── main/              # Electron main process
│   ├── database/      # SQLite schemas and operations
│   ├── main.ts        # Main Electron process
│   ├── preload.ts     # IPC bridge
│   └── utils.ts       # Utilities
├── renderer/          # React frontend
│   ├── components/    # UI components
│   │   └── ui/        # shadcn/ui components
│   ├── lib/           # Utilities
│   └── App.tsx        # Main React app
└── shared/            # Shared types and utilities
    └── types.ts       # TypeScript interfaces
```

### Database Schema
- **songs**: Music files with metadata and playback position
- **schedules**: Weekly schedule configuration
- **hymns**: Special hymns (national/school)
- **settings**: Application configuration
- **execution_log**: Playback history

### Music Organization
Music files are organized in folders:
- `sinal/` - Main bell sounds
- `oracao/` - Prayer background music
- `hinos/` - National and school hymns
- `entrada/` - Student entrance music
- `especiais/` - Special occasion music

## Key Features Implemented

✅ **Core Setup**: Electron + React + TypeScript + shadcn/ui  
✅ **Database**: SQLite with complete schema and IPC handlers  
✅ **Music Management**: File upload, organization by folders, drag & drop interface  
✅ **Dashboard**: Real-time clock, system status, quick action buttons with dynamic next signal  
✅ **Modern UI**: Tabbed interface with professional design  
✅ **Audio System**: Complete Howler.js integration with playlist support  
✅ **Manual Controls**: Functional buttons for hymns, manual signals, and prayer background  
✅ **Scheduling System**: node-cron integration with weekly schedules and folder selection  
✅ **Audio Player**: Professional player with controls, volume, progress tracking  
✅ **Schedule Management UI**: Complete interface for creating/editing weekly schedules  
✅ **Backup/Restore**: Complete system backup and migration with JSZip compression  
✅ **Settings Management**: Volume control, system preferences, app information  
✅ **Professional Installer**: electron-builder with NSIS installer for Windows  
✅ **System Tray**: Bandeja do Windows com menu contextual e notificações  
✅ **Random Mode**: Modo aleatório para navegação entre músicas  
✅ **Advanced Settings**: Configurações funcionais para inicialização e comportamento  

## Key Features Pending

⏳ **Auto-Update**: GitHub-based update system (optional enhancement)  
⏳ **Advanced Audio**: Crossfade, equalizer, múltiplas zonas  
⏳ **Smart Scheduling**: Agendamentos sazonais e condicionais  
⏳ **Remote Control**: Interface web para controle móvel  
⏳ **Analytics**: Dashboard com estatísticas e relatórios

## IPC API

The main process exposes these APIs via `window.electronAPI`:
- `database.*` - All SQLite operations (songs, schedules, hymns, settings, logs)
- `fs.*` - File system operations for music management
- `audio.*` - Complete audio playback system with Howler.js
- `scheduler.*` - Scheduling operations (next signal, toggle, counts)
- `backup.*` - Backup and restore operations with JSZip compression

## Development Notes

- Build system is fully configured with TypeScript + Vite
- Database is automatically initialized on first run
- Music folders are created automatically in user data directory
- All database operations use prepared statements for security
- IPC handlers are centralized in main.ts for maintainability
- Professional installer configured with electron-builder
- Complete backup system with JSZip compression
- Modern UI with shadcn/ui components and responsive design

## Build and Distribution

```bash
# Development
npm run dev

# Production build
npm run build

# Create installer (Windows)
npm run dist:win

# Test packaging
npm run pack
```

## Project Status

**🎉 FREE VERSION v1.5.6** - Sistema completo e livre com todas as funcionalidades disponíveis sem limitações. Inclui system tray, modo aleatório, configurações avançadas, e todas as funcionalidades de gestão de áudio e agendamentos. Versão open-source pronta para deploy em ambientes escolares sem necessidade de licenciamento.

## Initial Memory

- Project initialized with core Electron + React + TypeScript setup
- Basic project structure and development workflow established

## Memories

- Implemented final version with complete features and production-ready status
- Removed all licensing and authentication systems to create a free, open-source version
- Simplified UI components and removed SaaS integration features
- Maintained all core functionality while removing license validation and cloud authentication