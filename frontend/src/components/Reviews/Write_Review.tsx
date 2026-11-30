import { useState } from "react";
import type { ReviewData } from "./Review";

interface WriteReviewProps {
    classId: number;
    className: string;
    instructorName?: string;
    existingReview?: ReviewData | null;
    onSubmit: (review: Partial<ReviewData>) => void;
}

function WriteReview({
    classId,
    className,
    instructorName,
    existingReview,
    onSubmit,
}: WriteReviewProps) {
    const isEditing = Boolean(existingReview);

    const [rating, setRating] = useState(
        existingReview?.rating ?? 5
    );

    const [teacherScore, setTeacherScore] = useState(
        existingReview?.teacherScore ?? 5
    );

    const [contentScore, setContentScore] = useState(
        existingReview?.contentScore ?? 5
    );

    const [pacingScore, setPacingScore] = useState(
        existingReview?.pacingScore ?? 5
    );

    const [reviewText, setReviewText] = useState(
        existingReview?.reviewText ?? ""
    );

    function handleSubmit(
        e: React.FormEvent<HTMLFormElement>
    ) {
        e.preventDefault();

        onSubmit({
            reviewId: existingReview?.reviewId,
            classId,
            className,
            instructorName,
            rating,
            teacherScore,
            contentScore,
            pacingScore,
            reviewText,
        });
    }

    return (
        <div
            style={{
                width: "max(70vw, 400px)",
                margin: "0 auto",
                padding: "20px",
                boxSizing: "border-box",
            }}
        >
            <form
                onSubmit={handleSubmit}
                style={{
                    border: "1px solid #ddd",
                    borderRadius: "8px",
                    padding: "20px",
                }}
            >
                <h2>
                    {isEditing
                        ? "Edit Review"
                        : "Leave a Review:"}
                </h2>

                <p>
                    <strong>{className}</strong>
                </p>

                {instructorName && (
                    <p>Instructor: {instructorName}</p>
                )}

                <div style={{ marginBottom: "15px" }}>
                    <label>
                        Overall Rating
                        <br />
                        <select
                            value={rating}
                            onChange={(e) =>
                                setRating(Number(e.target.value))
                            }
                        >
                            {[1, 2, 3, 4, 5].map((value) => (
                                <option
                                    key={value}
                                    value={value}
                                >
                                    {value}/5
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                <div style={{ marginBottom: "15px" }}>
                    <label>
                        Teacher Score
                        <br />
                        <select
                            value={teacherScore}
                            onChange={(e) =>
                                setTeacherScore(
                                    Number(e.target.value)
                                )
                            }
                        >
                            {[1, 2, 3, 4, 5].map((value) => (
                                <option
                                    key={value}
                                    value={value}
                                >
                                    {value}/5
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                <div style={{ marginBottom: "15px" }}>
                    <label>
                        Content Score
                        <br />
                        <select
                            value={contentScore}
                            onChange={(e) =>
                                setContentScore(
                                    Number(e.target.value)
                                )
                            }
                        >
                            {[1, 2, 3, 4, 5].map((value) => (
                                <option
                                    key={value}
                                    value={value}
                                >
                                    {value}/5
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                <div style={{ marginBottom: "15px" }}>
                    <label>
                        Pacing Score
                        <br />
                        <select
                            value={pacingScore}
                            onChange={(e) =>
                                setPacingScore(
                                    Number(e.target.value)
                                )
                            }
                        >
                            {[1, 2, 3, 4, 5].map((value) => (
                                <option
                                    key={value}
                                    value={value}
                                >
                                    {value}/5
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                <div style={{ marginBottom: "15px" }}>
                    <label>
                        Feedback:
                        <br />
                        <textarea
                            rows={5}
                            value={reviewText}
                            onChange={(e) =>
                                setReviewText(
                                    e.target.value
                                )
                            }
                            placeholder="Share your thoughts about the course..."
                            style={{
                                width: "100%",
                                resize: "vertical",
                            }}
                        />
                    </label>
                </div>

                <button
                    type="submit"
                    style={{
                        backgroundColor: "#2563eb",
                        color: "white",
                        border: "none",
                        padding: "10px 16px",
                        borderRadius: "4px",
                        cursor: "pointer",
                    }}
                >
                    {isEditing
                        ? "Edit Review"
                        : "Submit Review"}
                </button>
            </form>
        </div>
    );
}

export default WriteReview;