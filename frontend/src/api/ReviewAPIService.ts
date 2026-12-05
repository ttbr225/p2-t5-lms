import api from "./axios";
import type { ReviewData } from "../components/Reviews/Review";

export interface ReviewSubmission {
    userId: number;
    classId: number;
    rating: number;
    teacherScore: number;
    contentScore: number;
    pacingScore: number;
    reviewText: string;
}

export async function getReviewsByClassId(
    classId: number
): Promise<ReviewData[]> {
    const response = await api.get<ReviewData[]>(`/api/reviews/${classId}`);
    return response.data;
}

export async function getReviewByStudentIdAndClassId(
    studentId: number,
    classId: number
): Promise<ReviewSubmission | null> {
    const response = await api.get<ReviewSubmission | null>(
        `/api/reviews/${studentId}/${classId}`
    );
    return response.data || null;
}

export async function postReview(
    review: ReviewSubmission
): Promise<void> {
    await api.post("/api/reviews", review);
}

export async function putReview(
    review: ReviewSubmission
): Promise<void> {
    await api.put(
        `/api/reviews/${review.userId}/${review.classId}`,
        review
    );
}
