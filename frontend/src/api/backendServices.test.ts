// Runtime validation coverage for backend-connected course and curriculum flows.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxiosResponse } from 'axios';
import api from './axios';
import { curriculumAPIService } from './CurriculumAPIService';
import { adminAPIService } from './AdminAPIService';
import type { CourseApiResponse } from './CourseAPIService';
import type { NewCurriculum } from '../features/curriculum/curriculum';
import { getCourseCatalog, getCourses, getTeachingCourses } from '../services/courseService';
import { enroll, loadModule4, submitAssessment } from '../features/module4/module4Service';

function response<T>(data: T, status = 200): AxiosResponse<T> {
  return {
    data,
    status,
    statusText: 'OK',
    headers: {},
    config: { headers: {} as AxiosResponse<T>['config']['headers'] },
  };
}

const course: CourseApiResponse = {
  id: 8,
  title: 'Java Basics',
  description: 'Learn Java',
  category: 'Development',
  instructor: 'Taylor Teacher',
  lessons: 12,
  durationHours: 8,
  isActive: true,
  startDate: '2026-01-01',
  endDate: '2027-01-01',
  theme: ['#0369a1', '#164e63'],
};

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('course API', () => {
  it('loads enrolled courses and converts date strings', async () => {
    vi.spyOn(api, 'get').mockResolvedValue(response([course]));

    const courses = await getCourses();

    expect(api.get).toHaveBeenCalledWith('classes/enrolled');
    expect(courses[0].startDate).toEqual(new Date('2026-01-01T00:00:00'));
    expect(courses[0].endDate).toEqual(new Date('2027-01-01T00:00:00'));
  });

  it('loads the full catalog separately from enrolled courses', async () => {
    vi.spyOn(api, 'get').mockResolvedValue(response([course]));

    await getCourseCatalog();

    expect(api.get).toHaveBeenCalledWith('courses');
  });

  it('loads only the authenticated teacher’s courses', async () => {
    vi.spyOn(api, 'get').mockResolvedValue(response([course]));

    const courses = await getTeachingCourses();

    expect(api.get).toHaveBeenCalledWith('classes/teaching');
    expect(courses).toHaveLength(1);
    expect(courses[0].startDate).toEqual(new Date('2026-01-01T00:00:00'));
  });
});

describe('enrollment and assessment API', () => {
  it('loads progress together with the full course catalog', async () => {
    const progress = {
      courseIds: [8],
      results: {},
      assessments: [],
    };
    vi.spyOn(api, 'get').mockImplementation(async (url) => (
      url === 'v1/module4/progress' ? response(progress) : response([course])
    ));

    const data = await loadModule4();

    expect(data.courses[0].id).toBe(8);
    expect(data.courseIds).toEqual([8]);
    expect(api.get).toHaveBeenCalledWith('v1/module4/progress');
    expect(api.get).toHaveBeenCalledWith('courses');
  });

  it('posts enrollments and assessment answers to their backend routes', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue(response(undefined, 204));

    await enroll(8);
    await submitAssessment(17, { q1: 'a' }, 'attempt-1');

    expect(post).toHaveBeenNthCalledWith(1, 'v1/module4/enrollments/8', {});
    expect(post).toHaveBeenNthCalledWith(2, 'v1/assessments/17/attempts', {
      answers: { q1: 'a' },
      attemptId: 'attempt-1',
    });
  });
});

describe('curriculum API', () => {
  it('loads and creates curricula through the authenticated API', async () => {
    const curriculum = {
      id: 1,
      title: 'Java Path',
      description: '',
      category: 'Development' as const,
      level: 'Beginner' as const,
      courseIds: [8],
      theme: ['#a5b4fc', '#4f46e5'] as [string, string],
    };
    const get = vi.spyOn(api, 'get').mockResolvedValue(response([curriculum]));
    const post = vi.spyOn(api, 'post').mockResolvedValue(response(curriculum));
    const input: NewCurriculum = {
      title: curriculum.title,
      description: curriculum.description,
      category: curriculum.category,
      level: curriculum.level,
      courseIds: curriculum.courseIds,
    };

    await curriculumAPIService.getCurricula();
    await curriculumAPIService.createCurriculum(input);

    expect(get).toHaveBeenCalledWith('curricula');
    expect(post).toHaveBeenCalledWith('curricula', input);
  });
});

describe('admin API', () => {
  it('loads the dashboard and creates administrator accounts through admin routes', async () => {
    const dashboard = {
      metrics: {
        totalUsers: 4,
        students: 2,
        teachers: 1,
        admins: 1,
        classes: 3,
        enrollments: 5,
        assessments: 2,
        reviews: 1,
        notifications: 2,
        httpRequestsSinceStartup: 12,
      },
      trafficEndpoints: [],
      auditEvents: [],
    };
    const get = vi.spyOn(api, 'get').mockResolvedValue(response(dashboard));
    const post = vi.spyOn(api, 'post').mockResolvedValue(response({
      userId: 7,
      firstName: 'New',
      lastName: 'Admin',
      email: 'new.admin@example.com',
      role: 'ADMIN',
    }));

    await adminAPIService.getDashboard();
    await adminAPIService.createAdmin({
      firstName: 'New',
      lastName: 'Admin',
      email: 'new.admin@example.com',
      password: 'Passw0rd!',
    });

    expect(get).toHaveBeenCalledWith('admin/dashboard');
    expect(post).toHaveBeenCalledWith('admin/admins', {
      firstName: 'New',
      lastName: 'Admin',
      email: 'new.admin@example.com',
      password: 'Passw0rd!',
    });
  });
});
