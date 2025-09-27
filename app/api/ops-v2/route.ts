// RTC Tool - Persistent Undo/Redo Operations API v2
// Author: Paresh Kondeti
// Date: January 2025
// Handles storing and retrieving undo/redo operations for persistent functionality

import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  try {
    if (!supabaseServer) {
      return NextResponse.json({ error: 'Supabase not configured.' }, { status: 500 })
    }

    const { room_id, user_email, client_id, group_id, redo_update, undo_update, meta } = await req.json()
    
    if (!room_id || !user_email || !client_id || !group_id || !redo_update || !undo_update) {
      return NextResponse.json({ 
        error: 'Missing required fields: room_id, user_email, client_id, group_id, redo_update, undo_update' 
      }, { status: 400 })
    }

    // Convert arrays back to Uint8Array for storage
    const redoBytes = new Uint8Array(redo_update)
    const undoBytes = new Uint8Array(undo_update)

    const { error } = await supabaseServer
      .from('document_ops_v2')
      .insert({
        room_id,
        user_email,
        client_id,
        group_id,
        redo_update: redoBytes,
        undo_update: undoBytes,
        meta: meta || {}
      })

    if (error) {
      console.error('Insert operation failed', error)
      return NextResponse.json({ error: 'Insert failed', details: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('Ops v2 POST error', e)
    return NextResponse.json({ error: 'Unexpected error', details: e?.message ?? String(e) }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    if (!supabaseServer) {
      return NextResponse.json({ error: 'Supabase not configured.' }, { status: 500 })
    }

    const { searchParams } = new URL(req.url)
    const room_id = searchParams.get('room_id')
    const user_email = searchParams.get('user_email')
    const limit = Math.min(Number(searchParams.get('limit') || 100), 500)

    if (!room_id || !user_email) {
      return NextResponse.json({ error: 'Missing room_id or user_email' }, { status: 400 })
    }

    const { data, error } = await supabaseServer
      .from('document_ops_v2')
      .select('id, room_id, user_email, client_id, group_id, redo_update, undo_update, meta, created_at')
      .eq('room_id', room_id)
      .eq('user_email', user_email)
      .order('created_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('Fetch operations failed', error)
      return NextResponse.json({ error: 'Fetch failed', details: error.message }, { status: 500 })
    }

    // Convert Uint8Array blobs to arrays for JSON transport
    const serializedOps = data?.map(op => ({
      ...op,
      redo_update: Array.from(op.redo_update),
      undo_update: Array.from(op.undo_update),
    })) || []

    return NextResponse.json({ ops: serializedOps })
  } catch (e: any) {
    console.error('Ops v2 GET error', e)
    return NextResponse.json({ error: 'Unexpected error', details: e?.message ?? String(e) }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!supabaseServer) {
      return NextResponse.json({ error: 'Supabase not configured.' }, { status: 500 })
    }

    const { searchParams } = new URL(req.url)
    const room_id = searchParams.get('room_id')
    const user_email = searchParams.get('user_email')
    const older_than_days = Number(searchParams.get('older_than_days') || 30)

    if (!room_id || !user_email) {
      return NextResponse.json({ error: 'Missing room_id or user_email' }, { status: 400 })
    }

    // Delete operations older than specified days
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - older_than_days)

    const { error } = await supabaseServer
      .from('document_ops_v2')
      .delete()
      .eq('room_id', room_id)
      .eq('user_email', user_email)
      .lt('created_at', cutoffDate.toISOString())

    if (error) {
      console.error('Delete operations failed', error)
      return NextResponse.json({ error: 'Delete failed', details: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('Ops v2 DELETE error', e)
    return NextResponse.json({ error: 'Unexpected error', details: e?.message ?? String(e) }, { status: 500 })
  }
}
