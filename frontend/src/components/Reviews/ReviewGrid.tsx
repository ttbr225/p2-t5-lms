import { useEffect, useState } from "react";
import { getReviewsByClassId } from "../../api/ReviewAPIService";
import Review from "./Review";
import type { ReviewData } from "./Review";

function ReviewGrid({ classId }: { classId: number }) {
    const [reviews, setReviews] = useState<ReviewData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError(null);

        getReviewsByClassId(classId)
            .then((reviews) => {
                if (active) setReviews(reviews);
            })
            .catch((failure: unknown) => {
                if (active) {
                    setError(
                        failure instanceof Error
                            ? failure.message
                            : "Could not load reviews."
                    );
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [classId]);

    if (loading) return <p>Loading reviews...</p>;
    if (error) return <p role="alert">{error}</p>;
    if (reviews.length === 0) return <p>No reviews for this class yet.</p>;

    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
                gap: "20px",
                maxWidth: "1200px",
                margin: "0 auto",
                padding: "20px",
            }}
        >
            {reviews.map((review) => (
                <Review
                    key={`${review.userId}-${review.classId}`}
                    initialReview={review}
                />
            ))}
        </div>
    );
}

export default ReviewGrid;