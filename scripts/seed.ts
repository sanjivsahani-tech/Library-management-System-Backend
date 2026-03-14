import { BookModel } from '../src/services/catalog/models/book.model.js';
import { CategoryModel } from '../src/services/catalog/models/category.model.js';
import { createJobLogger } from '../src/config/logger.js';
import { MemberModel } from '../src/services/member/models/member.model.js';
import { runSeed, upsertAdminUser } from './helpers/seed-utils.js';

const seedLogger = createJobLogger('sample-seed');

void runSeed('sample-seed', async () => {
  await upsertAdminUser();

  const categoryPayloads = [
    {
      name: 'Fiction',
      slug: 'fiction',
      description: 'General fiction titles.',
      status: 'ACTIVE' as const,
      sortOrder: 1,
    },
    {
      name: 'Science',
      slug: 'science',
      description: 'Science and technology books.',
      status: 'ACTIVE' as const,
      sortOrder: 2,
    },
    {
      name: 'History',
      slug: 'history',
      description: 'History and civilization titles.',
      status: 'ACTIVE' as const,
      sortOrder: 3,
    },
  ];

  const categories = await Promise.all(
    categoryPayloads.map((category) =>
      CategoryModel.findOneAndUpdate(
        { slug: category.slug },
        { $set: category, $setOnInsert: { isDeleted: false, deletedAt: null } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      ).exec(),
    ),
  );

  const categoryIdsBySlug = new Map(
    categories
      .filter(Boolean)
      .map((category) => [category?.slug as string, category?._id]),
  );

  const members = [
    {
      memberCode: 'MBR-1001',
      firstName: 'Aarav',
      lastName: 'Sharma',
      email: 'aarav.sharma@example.com',
      membershipType: 'PUBLIC' as const,
      status: 'ACTIVE' as const,
      notes: 'Seeded sample public member.',
    },
    {
      memberCode: 'MBR-1002',
      firstName: 'Sara',
      lastName: 'Khan',
      email: 'sara.khan@example.com',
      membershipType: 'STUDENT' as const,
      status: 'ACTIVE' as const,
      notes: 'Seeded sample student member.',
    },
  ];

  await Promise.all(
    members.map((member) =>
      MemberModel.findOneAndUpdate(
        { memberCode: member.memberCode },
        { $set: member, $setOnInsert: { isDeleted: false, deletedAt: null } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      ).exec(),
    ),
  );

  const books = [
    {
      title: 'Clean Code',
      isbn: '9780132350884',
      authors: ['Robert C. Martin'],
      categoryIds: [categoryIdsBySlug.get('science')].filter(Boolean),
      publisher: 'Prentice Hall',
      publishedYear: 2008,
      language: 'English',
      tags: ['software', 'clean-code'],
      totalCopies: 5,
      availableCopies: 5,
      status: 'ACTIVE' as const,
    },
    {
      title: 'Sapiens',
      isbn: '9780062316097',
      authors: ['Yuval Noah Harari'],
      categoryIds: [categoryIdsBySlug.get('history')].filter(Boolean),
      publisher: 'Harper',
      publishedYear: 2015,
      language: 'English',
      tags: ['history', 'civilization'],
      totalCopies: 4,
      availableCopies: 4,
      status: 'ACTIVE' as const,
    },
    {
      title: 'The Alchemist',
      isbn: '9780061122415',
      authors: ['Paulo Coelho'],
      categoryIds: [categoryIdsBySlug.get('fiction')].filter(Boolean),
      publisher: 'HarperOne',
      publishedYear: 1993,
      language: 'English',
      tags: ['fiction', 'novel'],
      totalCopies: 6,
      availableCopies: 6,
      status: 'ACTIVE' as const,
    },
  ];

  await Promise.all(
    books.map((book) =>
      BookModel.findOneAndUpdate(
        { isbn: book.isbn },
        {
          $set: {
            ...book,
            categoryIds: book.categoryIds,
          },
          $setOnInsert: { isDeleted: false, deletedAt: null },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        },
      ).exec(),
    ),
  );

  seedLogger.info(
    {
      categoriesSeeded: categoryPayloads.length,
      membersSeeded: members.length,
      booksSeeded: books.length,
    },
    'Sample data seeded.',
  );
});
