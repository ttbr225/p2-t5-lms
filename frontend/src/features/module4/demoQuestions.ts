import type { Assessment } from './assessment';

export const demoAssessments: Assessment[] = [
  {
    id: 1,
    courseId: 8,
    moduleId: 'rest-fundamentals',
    title: 'REST API Fundamentals',
    description: 'Check your understanding of HTTP methods and response status codes.',
    questions: [
      {
        id: 'read',
        prompt: 'Which HTTP method retrieves an existing resource?',
        options: [
          { id: 'post', label: 'POST' },
          { id: 'get', label: 'GET' },
          { id: 'delete', label: 'DELETE' },
        ],
      },
      {
        id: 'created',
        prompt: 'Which response status indicates that a resource was created?',
        options: [
          { id: '200', label: '200 OK' },
          { id: '204', label: '204 No Content' },
          { id: '201', label: '201 Created' },
        ],
      },
      {
        id: 'missing',
        prompt: 'Which response status indicates that a requested resource could not be found?',
        options: [
          { id: '404', label: '404 Not Found' },
          { id: '400', label: '400 Bad Request' },
          { id: '500', label: '500 Internal Server Error' },
        ],
      },
    ],
  },
];

export const demoAnswerKeys: Record<number, Record<string, string>> = {
  1: { read: 'get', created: '201', missing: '404' },
};
