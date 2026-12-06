/** @file Creates the local collections/indexes without deleting or replacing documents. */
(() => {
  // Like USE lms_content in SQL: select the database on the connected server.
  db = db.getSiblingDB("lms_content");
  for (const name of [
    "lessons_mongo",
    "assignments_mongo",
    "question_bank",
    "assessment_attempts",
  ]) {
    if (!db.getCollectionNames().includes(name)) {
      db.createCollection(name);
      print(`Created ${name}`);
    }
  }

  /** Keeps existing equivalent indexes, including indexes created under another name. */
  function ensureIndex(collection, key, options = {}) {
    const same = collection
      .getIndexes()
      .find((index) => JSON.stringify(index.key) === JSON.stringify(key));
    if (same && (!options.unique || same.unique)) return;
    if (same && options.unique) {
      throw new Error(
        `${collection.getName()} already has a nonunique index on ${JSON.stringify(key)}. Review it before adding the required unique index.`,
      );
    }
    collection.createIndex(key, options);
  }
  // This unique assessment ID matches the existing SQL primary key and Module 4 guide.
  ensureIndex(
    db.assignments_mongo,
    { assignments_id: 1 },
    { unique: true, name: "uq_assignment_sql_id" },
  );
  ensureIndex(
    db.assignments_mongo,
    { class_id: 1, module_id: 1 },
    { name: "idx_assignment_module" },
  );
  ensureIndex(
    db.lessons_mongo,
    { class_id: 1, module_id: 1 },
    { name: "idx_lesson_module" },
  );
  ensureIndex(db.question_bank, { class_id: 1 }, { name: "idx_bank_class" });
  print("Collections are ready. Existing documents were left unchanged.");
})();
