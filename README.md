# RTC Tool - Real-Time Collaborative Editor with Persistent Undo/Redo

A modern, real-time collaborative document editor built with Next.js, featuring live collaboration, version history, and **persistent undo/redo functionality** that survives page refreshes and browser sessions.

## 🚀 Features

- **Real-time Collaboration**: Multiple users can edit documents simultaneously
- **Live Cursor Tracking**: See where other users are editing in real-time
- **Version History**: Complete document versioning with restore capabilities
- **Custom Version Names**: Save versions with custom names (e.g., "Final Draft", "Review Copy")
- **Version Search**: Search through version history by name, author, or version number
- **Persistent Undo/Redo**: Undo/redo operations persist across sessions and page refreshes
- **Custom Undo/Redo System**: localStorage-based history with 50+ operation memory
- **Auto-save**: Automatic document saving every 60 seconds
- **Export Options**: Export documents as JSON, TXT, or Word formats
- **Join/Leave Notifications**: Toast notifications for user presence
- **Authentication**: Secure user authentication with Clerk
- **Database Integration**: Persistent storage with Supabase
- **Responsive Design**: Works seamlessly across all devices

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Real-time**: Liveblocks for collaborative features
- **Editor**: Lexical rich text editor
- **Authentication**: Clerk
- **Database**: Supabase
- **UI Components**: Shadcn/ui

## 📦 Installation

1. **Clone the repository**
```bash
   git clone https://github.com/PareshKondeti/RTc_Tool_undoredo.git
   cd RTc_Tool_undoredo
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory:
```env
   # Clerk Authentication
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

   # Liveblocks
   NEXT_PUBLIC_LIVEBLOCKS_PUBLIC_KEY=your_liveblocks_public_key
   LIVEBLOCKS_SECRET_KEY=your_liveblocks_secret_key

   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   SUPABASE_SERVICE_ROLE=your_supabase_service_role_key
   ```

4. **Run the development server**
```bash
npm run dev
```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🗄️ Database Setup

The application uses Supabase for data persistence. Set up the following tables:

### Documents Table
```sql
CREATE TABLE documents (
  room_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Document Versions Table
```sql
CREATE TABLE document_versions (
  id SERIAL PRIMARY KEY,
  room_id TEXT REFERENCES documents(room_id),
  version INTEGER NOT NULL,
  author_email TEXT NOT NULL,
  content_json JSONB NOT NULL,
  version_name TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add indexes for better search performance
CREATE INDEX idx_document_versions_name ON document_versions(version_name);
CREATE INDEX idx_document_versions_name_lower ON document_versions(lower(version_name));
```

### Document Operations Table (v2)
```sql
CREATE TABLE document_ops_v2 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id TEXT NOT NULL,
  user_email TEXT NOT NULL,
  client_id BIGINT NOT NULL,
  group_id UUID NOT NULL,
  redo_update BYTEA NOT NULL,
  undo_update BYTEA NOT NULL,
  meta JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_document_ops_v2_room ON document_ops_v2(room_id);
CREATE INDEX idx_document_ops_v2_user ON document_ops_v2(user_email);
```

## 🎯 Key Features Implementation

### Persistent Undo/Redo System
This project implements a **custom persistent undo/redo system** that goes beyond standard browser undo/redo:

- **localStorage Persistence**: Undo/redo history is saved locally and survives page refreshes
- **Auto-save Integration**: Automatically saves editor state every 2 seconds after typing stops
- **Cross-session Continuity**: Users can refresh the page and still access their undo/redo history
- **Real-time Sync**: Undo/redo operations are synchronized across all connected users
- **Memory Management**: Maintains up to 50 undo/redo operations with automatic cleanup

**Technical Implementation:**
- Custom `PersistentToolbarPlugin` with localStorage-based history
- `createCustomPersistentUndoRedo` function for managing undo/redo stacks
- Integration with Lexical editor's state management
- Debounced auto-save to prevent excessive localStorage writes

### Real-time Collaboration
- Built with Liveblocks for seamless real-time editing
- Live cursor tracking and user presence
- Conflict-free collaborative editing

### Version History
- **Automatic document versioning** with incremental version numbers
- **Custom version naming** - Save versions with meaningful names
- **Version search functionality** - Find versions by name, author, or number
- **Restore to any previous version** with one-click restoration
- **Version comparison and management** with change detection

### Persistent Undo/Redo
- **Custom localStorage-based system** for local persistence
- **Cross-session persistence** - undo/redo survives page refreshes
- **Auto-save integration** with 2-second debounced saving
- **50+ operation history** with automatic cleanup
- **Real-time synchronization** via Liveblocks

### Export Functionality
- Multiple export formats (JSON, TXT, Word)
- One-click document export
- Preserve formatting and structure

## 🔧 API Endpoints

- `POST /api/versions` - Save document version
- `GET /api/versions` - Retrieve document versions
- `POST /api/versions/revert` - Restore from version
- `POST /api/ops-v2` - Save undo/redo operations (v2)
- `GET /api/ops-v2` - Retrieve operations history (v2)
- `POST /api/liveblocks-auth` - Liveblocks authentication

## 📱 Responsive Design

The application is fully responsive and optimized for:
- Desktop computers
- Tablets
- Mobile devices
- Various screen sizes

## 🚀 Deployment

The application can be deployed to:
- Vercel (recommended)
- Netlify
- Any Node.js hosting platform

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 👨‍💻 Author

**Paresh Kondeti**
- GitHub: [@PareshKondeti](https://github.com/PareshKondeti)
- Project: [RTC Tool with Persistent Undo/Redo](https://github.com/PareshKondeti/RTc_Tool_undoredo)

---

Built with ❤️ using Next.js, Liveblocks, and modern web technologies.
