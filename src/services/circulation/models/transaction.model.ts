import { Schema, model } from 'mongoose';

import {
  FINE_TRIGGER_STATUSES,
  TRANSACTION_STATUSES,
  type RenewalHistoryEntry,
  type Transaction,
  type TransactionBookSnapshot,
  type TransactionMemberSnapshot,
} from '../types/circulation.types.js';

const memberSnapshotSchema = new Schema<TransactionMemberSnapshot>(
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

const bookSnapshotSchema = new Schema<TransactionBookSnapshot>(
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

const renewalHistorySchema = new Schema<RenewalHistoryEntry>(
  {
    renewedAt: {
      type: Date,
      required: true,
    },
    previousDueDate: {
      type: Date,
      required: true,
    },
    newDueDate: {
      type: Date,
      required: true,
    },
    renewedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    _id: false,
  },
);

const transactionSchema = new Schema<Transaction>(
  {
    transactionCode: {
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
    issuedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    returnedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    issueDate: {
      type: Date,
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    returnDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: TRANSACTION_STATUSES,
      default: 'ISSUED',
    },
    renewalCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxRenewals: {
      type: Number,
      default: 2,
      min: 0,
    },
    lastRenewedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: null,
      maxlength: 500,
    },
    fineTriggerStatus: {
      type: String,
      enum: FINE_TRIGGER_STATUSES,
      default: 'NONE',
    },
    fineTriggerMarkedAt: {
      type: Date,
      default: null,
    },
    memberSnapshot: {
      type: memberSnapshotSchema,
      required: true,
    },
    bookSnapshot: {
      type: bookSnapshotSchema,
      required: true,
    },
    renewalHistory: {
      type: [renewalHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

transactionSchema.index({ transactionCode: 1 }, { unique: true });
transactionSchema.index({ memberId: 1, status: 1, issueDate: -1 });
transactionSchema.index({ bookId: 1, status: 1, issueDate: -1 });
transactionSchema.index({ dueDate: 1, status: 1 });
transactionSchema.index({ status: 1, fineTriggerStatus: 1, dueDate: 1 });
transactionSchema.index({ createdAt: -1 });

export const TransactionModel = model<Transaction>('Transaction', transactionSchema);
