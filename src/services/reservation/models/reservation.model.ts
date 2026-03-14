import { Schema, model } from 'mongoose';

import {
  RESERVATION_STATUSES,
  type Reservation,
  type ReservationBookSnapshot,
  type ReservationMemberSnapshot,
} from '../types/reservation.types.js';

const memberSnapshotSchema = new Schema<ReservationMemberSnapshot>(
  {
    memberCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
  },
  {
    _id: false,
  },
);

const bookSnapshotSchema = new Schema<ReservationBookSnapshot>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    isbn: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
      maxlength: 32,
    },
    authors: {
      type: [String],
      required: true,
      default: [],
    },
  },
  {
    _id: false,
  },
);

const reservationSchema = new Schema<Reservation>(
  {
    reservationCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    memberId: {
      type: Schema.Types.ObjectId,
      ref: 'Member',
      required: true,
    },
    bookId: {
      type: Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    status: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: 'WAITING',
    },
    queuePosition: {
      type: Number,
      required: true,
      min: 1,
    },
    requestedAt: {
      type: Date,
      required: true,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: null,
      maxlength: 300,
    },
    fulfilledAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: null,
      maxlength: 500,
    },
    memberSnapshot: {
      type: memberSnapshotSchema,
      required: true,
    },
    bookSnapshot: {
      type: bookSnapshotSchema,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

reservationSchema.index({ reservationCode: 1 }, { unique: true });
reservationSchema.index(
  { memberId: 1, bookId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'WAITING' },
  },
);
reservationSchema.index(
  { bookId: 1, status: 1, queuePosition: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'WAITING' },
  },
);
reservationSchema.index({ memberId: 1, status: 1, requestedAt: -1 });
reservationSchema.index({ createdAt: -1 });

export const ReservationModel = model<Reservation>('Reservation', reservationSchema);
