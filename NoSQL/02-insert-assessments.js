/** @file Inserts the starting REST assessment and its question-bank examples. */
(() => {
  // Fill these with the matching MySQL IDs after the shared SQL data is ready.
  // These are database record IDs, not names or computer-folder paths.
  const COURSE_ID = 1;
  const TEACHER_ID = 1;
  const ASSESSMENT_ID = 1;
  const MODULE_ID = "rest-fundamentals";

  for (const [name, value] of Object.entries({
    COURSE_ID,
    TEACHER_ID,
    ASSESSMENT_ID,
  })) {
    if (!Number.isInteger(value) || value < 1 || value > 2147483647) {
      throw new Error(
        `Fill in ${name} from MySQL before running this file. Nothing was inserted.`,
      );
    }
  }
  if (typeof MODULE_ID !== "string" || !MODULE_ID.trim()) {
    throw new Error(
      "Fill in MODULE_ID from the matching SQL assessment. Preserve any existing legacy ID until it is migrated together with its references.",
    );
  }
  const lms = db.getSiblingDB("lms_content");
  if (
    !["assignments_mongo", "question_bank"].every((name) =>
      lms.getCollectionNames().includes(name),
    )
  ) {
    throw new Error("Run 01-create-collections.js first.");
  }
  if (
    !lms.assignments_mongo
      .getIndexes()
      .some(
        (index) =>
          index.unique &&
          JSON.stringify(index.key) === JSON.stringify({ assignments_id: 1 }),
      )
  ) {
    throw new Error(
      "Run 01-create-collections.js to create the unique assignment-ID index first.",
    );
  }

  const questions = [
    {
      id: "read",
      prompt: "Which HTTP method retrieves an existing resource?",
      options: [
        {
          id: "post",
          label: "POST",
        },
        {
          id: "get",
          label: "GET",
        },
        {
          id: "delete",
          label: "DELETE",
        },
      ],
      correct_option_id: "get",
    },
    {
      id: "created",
      prompt: "Which response status indicates that a resource was created?",
      options: [
        {
          id: "200",
          label: "200 OK",
        },
        {
          id: "204",
          label: "204 No Content",
        },
        {
          id: "201",
          label: "201 Created",
        },
      ],
      correct_option_id: "201",
    },
    {
      id: "missing",
      prompt:
        "Which response status indicates that a requested resource could not be found?",
      options: [
        {
          id: "404",
          label: "404 Not Found",
        },
        {
          id: "400",
          label: "400 Bad Request",
        },
        {
          id: "500",
          label: "500 Internal Server Error",
        },
      ],
      correct_option_id: "404",
    },
    {
      id: "q4",
      prompt: "Which Spring annotation marks a class as a REST controller?",
      options: [
        {
          id: "a",
          label: "@RestController",
        },
        {
          id: "b",
          label: "@Entity",
        },
        {
          id: "c",
          label: "@Bean",
        },
      ],
      correct_option_id: "a",
    },
    {
      id: "q5",
      prompt:
        "Which annotation binds a URL path segment to a controller parameter?",
      options: [
        {
          id: "a",
          label: "@RequestBody",
        },
        {
          id: "b",
          label: "@PathVariable",
        },
        {
          id: "c",
          label: "@Autowired",
        },
      ],
      correct_option_id: "b",
    },
  ];

  const existing = lms.assignments_mongo.findOne({
    assignments_id: ASSESSMENT_ID,
  });
  if (
    existing &&
    (Number(existing.class_id) !== COURSE_ID ||
      existing.module_id !== MODULE_ID)
  ) {
    throw new Error(
      "That assessment ID already belongs to another course/module. Existing content was not changed.",
    );
  }
  // Check all question IDs before inserting any documents.
  for (const question of questions) {
    const id = `seed-rest-${COURSE_ID}-${question.id}`;
    const bank = lms.question_bank.findOne({ _id: id });
    if (bank && Number(bank.class_id) !== COURSE_ID)
      throw new Error(`Question-bank ID ${id} belongs to another course.`);
  }

  const now = new Date();
  const assignment = {
    assignments_id: NumberInt(ASSESSMENT_ID),
    class_id: NumberInt(COURSE_ID),
    assessment_name: "REST API Fundamentals",
    module_id: MODULE_ID,
    question: questions,
    created_by: NumberInt(TEACHER_ID),
    created_at: now,
    modified_at: null,
    // The existing Spring backend fills missing dates from the matching SQL course.
    start_at: null,
    due_by: null,
  };
  // Insert only if missing. Rerunning does not replace a teacher's edited assessment.
  let inserted = lms.assignments_mongo.updateOne(
    { assignments_id: ASSESSMENT_ID },
    { $setOnInsert: assignment },
    { upsert: true },
  ).upsertedCount;

  for (const question of questions) {
    const id = `seed-rest-${COURSE_ID}-${question.id}`;
    // The teacher's existing bank UI expects choice IDs "1", "2", "3", etc.
    const options = question.options.map((option, index) => ({
      id: String(index + 1),
      label: option.label,
    }));
    const correct = String(
      question.options.findIndex(
        (option) => option.id === question.correct_option_id,
      ) + 1,
    );
    inserted += lms.question_bank.updateOne(
      { _id: id },
      {
        $setOnInsert: {
          _id: id,
          id,
          prompt: question.prompt,
          options,
          correct_option_id: correct,
          class_id: NumberInt(COURSE_ID),
          created_by: NumberInt(TEACHER_ID),
          created_at: now,
        },
      },
      { upsert: true },
    ).upsertedCount;
  }
  print(
    `Inserted ${inserted} missing assessment/question-bank documents. Existing documents were preserved.`,
  );
  print("No student attempts or answers were inserted.");
})();
