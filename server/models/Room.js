/**
 * Room.js — Mongoose Model for Practice Rooms
 *
 * WHAT IS A ROOM?
 * A "Room" is a temporary collaborative session between two users.
 * One user creates it and gets a short invite code. Another user joins with that code.
 * Once both are in, they can do a live interview with video, a shared code editor, and chat.
 *
 * KEY DESIGN DECISIONS:
 *
 * 1. roomId (6-char code) vs MongoDB _id
 *    - We use a short human-readable `roomId` (e.g., "XK92TZ") for sharing.
 *    - MongoDB _id is still the primary DB key — we never expose it publicly.
 *    - roomId has a unique index for O(log N) lookup when users join.
 *
 * 2. participants as an embedded subdocument array
 *    - Max 2 participants (1-on-1 design).
 *    - We store name + joinedAt for display, userId for auth verification.
 *    - Alternative would be a separate Participant collection, but for 1-on-1
 *      embedded docs are simpler and faster (no JOIN equivalent needed).
 *
 * 3. status lifecycle
 *    - "waiting"  — room created, waiting for the second participant
 *    - "active"   — both participants are connected
 *    - "ended"    — one or both users have left (room is over)
 *
 * 4. No message history stored
 *    - Chat messages are ephemeral (Socket.IO only, not persisted).
 *    - This keeps the model lean. Future improvement: add a Message model.
 *
 * 5. language stored on room
 *    - When the interviewer switches language in the Monaco editor, we sync
 *      this to the DB so re-joining (e.g., after page refresh) restores state.
 */

import mongoose from 'mongoose'

const participantSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        joinedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false } // no separate _id for subdocuments
)

const roomSchema = new mongoose.Schema(
    {
        /**
         * roomId — The short human-readable code users share to join a room.
         * Example: "XK92TZ"
         *
         * WHY NOT USE MongoDB _id?
         * ObjectIds are 24-char hex strings (e.g., "6650f1a2..."). Too long to share verbally
         * or type. A 6-char alphanumeric code is much friendlier for "hey, join room XK92TZ".
         *
         * HOW IT'S GENERATED:
         * Math.random().toString(36).substring(2, 8).toUpperCase()
         * → generates random base-36 chars (0-9, a-z), takes 6, uppercases them.
         */
        roomId: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true,
            minlength: 6,
            maxlength: 6,
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        /**
         * participants — embedded array of up to 2 users.
         * We validate max-2 at the controller level before saving.
         */
        participants: {
            type: [participantSchema],
            default: [],
            validate: {
                validator: (arr) => arr.length <= 2,
                message: 'A room can have at most 2 participants (1-on-1 only)',
            },
        },

        /**
         * language — the active coding language in the Monaco editor.
         * Stored so that rejoining restores the last selected language.
         *
         * The value here is the JDoodle language code (e.g., 'nodejs', 'python3').
         * The Monaco editor uses a separate syntax highlighter alias (e.g., 'javascript')
         * which we map on the frontend.
         */
        language: {
            type: String,
            default: 'nodejs',
            trim: true,
        },

        /**
         * status — Room lifecycle state machine:
         *
         *   CREATE       JOIN            LEAVE/DISCONNECT
         *   "waiting" ─────► "active" ────────────► "ended"
         */
        status: {
            type: String,
            enum: ['waiting', 'active', 'ended'],
            default: 'waiting',
        },
    },
    {
        timestamps: true, // adds createdAt + updatedAt automatically
    }
)

// ─── Indexes ───────────────────────────────────────────────────────────────────
/**
 * NOTE: roomId already has a unique index declared via `unique: true` on the
 * field definition above. Declaring it again here with schema.index() would
 * create a DUPLICATE index — Mongoose warns about this and it wastes storage.
 *
 * Rule: use EITHER `unique: true` on the field OR `schema.index()` — never both.
 *
 * WHY INDEX createdBy?
 * Useful if we later add a "My Rooms" page listing rooms a user created.
 */
roomSchema.index({ createdBy: 1 })

/**
 * WHY INDEX status?
 * Useful for admin analytics ("how many rooms are active right now?")
 * and cleanup jobs that archive old ended rooms.
 */
roomSchema.index({ status: 1 })

export default mongoose.model('Room', roomSchema)
