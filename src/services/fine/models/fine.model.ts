import { Schema, model } from 'mongoose';

import {
  FINE_STATUSES,
  PAYMENT_METHODS,
  type Fine,
  type FineMemberSnapshot,
  type FinePaymentEntry,
  type FineTransactionSnapshot,
} from '../types/fine.types.js';

const memberSnapshotSchema = new Schema<FineMemberSnapshot>(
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

const transactionSnapshotSchema = new Schema<FineTransactionSnapshot>(
  {
    transactionCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 40,
    },
    bookTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    returnDate: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  },
);

const paymentSchema = new Schema<FinePaymentEntry>(
  {
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    paidAt: {
      type: Date,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    reference: {
      type: String,
      trim: true,
      default: null,
      maxlength: 80,
    },
    notes: {
      type: String,
      trim: true,
      default: null,
      maxlength: 300,
    },
    receivedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    _id: false,
  },
);

const fineSchema = new Schema<Fine>(
  {
    fineCode: {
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
    transactionId: {
      type: Schema.Types.ObjectId,
      ref: 'Transaction',
      required: true,
    },
    status: {
      type: String,
      enum: FINE_STATUSES,
      default: 'UNPAID',
    },
    overdueDays: {
      type: Number,
      required: true,
      min: 1,
    },
    ratePerDay: {
      type: Number,
      required: true,
      min: 0.01,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    outstandingAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    calculatedAt: {
      type: Date,
      required: true,
    },
    paidAt: {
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
    transactionSnapshot: {
      type: transactionSnapshotSchema,
      required: true,
    },
    payments: {
      type: [paymentSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

fineSchema.index({ fineCode: 1 }, { unique: true });
fineSchema.index({ transactionId: 1 }, { unique: true });
fineSchema.index({ memberId: 1, status: 1, createdAt: -1 });
fineSchema.index({ status: 1, calculatedAt: -1 });
fineSchema.index({ createdAt: -1 });

export const FineModel = model<Fine>('Fine', fineSchema);
