/** @file Provides example lesson content while the backend is being built. */

import type { Lesson } from "../interfaces/Lessons/Lesson";

/** A Java lesson that demonstrates every currently supported optional section. */
export const sampleLesson: Lesson = {
  name: "Java Variables Introduction",
  learningObjectives: [
    "Explain what a variable is.",
    "Declare and initialize variables using suitable data types.",
    "Read and update the values stored in variables.",
    "Explain the difference between assigning and comparing values.",
  ],
  description: `A variable gives a name to a value that a program uses. Instead of repeating a value throughout your code, you can store it in a variable and refer to it by name. For example, studentCount might hold the number of students in a class.

diagram="https://upload.wikimedia.org/wikipedia/commons/7/7b/Variable_example.jpg" alt="An illustration of storing a value in a variable"

A variable declaration tells Java the variable's type and name. In the statement int studentCount = 12;, int is the type, studentCount is the name, and 12 is the starting value. Giving a variable its first value is called initialization. The semicolon ends the statement.

The type determines which values a variable can hold. Use int for whole numbers, such as 12. Use double for decimal values, such as 4.5. Use boolean for true or false. Use char for a single character in single quotes, such as 'A'. Use String, with a capital S, for text in double quotes, such as "Java Development".

Choose names that explain what the value means. completedLessons is easier to understand than x. Java names are case-sensitive, so studentCount and StudentCount are different names. A common naming style is camelCase: start with a lowercase letter and capitalize the beginning of each following word.

You can read a variable's value by using its name. For example, System.out.println(studentCount); prints its current value. You can also use variables in calculations, such as completedLessons + 1.

To change an existing variable, assign another value to its name. After int completedLessons = 2;, the statement completedLessons = 3; changes its value to 3. You do not write int again because you are updating the existing variable, rather than declaring another one.

In an assignment, Java works out the value on the right side of = and stores it in the variable on the left. Therefore, completedLessons = completedLessons + 1; reads the old value, adds one, and stores the result back in completedLessons.

A single equals sign, =, assigns a value. Two equals signs, ==, compare values. For example, completedLessons == 3 produces true when completedLessons contains 3. Comparing String text has different rules; use equals() for text comparisons.

The new value must be suitable for the variable's type. You cannot assign the text "three" to an int variable. Also, a local variable—a variable declared inside a method—must have a value before you read it.

Variables also have a scope: the part of your program where their names can be used. A local variable declared inside a pair of braces is available from its declaration to the end of that block. For this lesson, keep your example variables inside the main method.`,
  videoUrl: "https://www.youtube.com/watch?v=3Bf2Y9NBcck",
  realWorldExample: `An LMS needs to remember information while a student studies.

A String can hold the student's name. An int can hold the number of completed lessons. A boolean can hold whether the current lesson is complete.

diagram="https://upload.wikimedia.org/wikipedia/commons/f/f7/Variable_example2.jpg" alt="A diagram showing how a variable stores a value"

When the student finishes a lesson, the program can change lessonComplete from false to true and increase completedLessons by one.`,
  implementation: {
    description:
      "This complete Java program declares three variables, updates two of them, and prints the results. Run it in IntelliJ as Main.java.",
    code: `public class Main {
    public static void main(String[] args) {
        String studentName = "Alex";
        int completedLessons = 2;
        boolean lessonComplete = false;

        lessonComplete = true;
        completedLessons = completedLessons + 1;

        System.out.println("Student: " + studentName);
        System.out.println("Completed lessons: " + completedLessons);
        System.out.println("Current lesson complete: " + lessonComplete);
    }
}`,
  },
  practiceActivity: `Inside a main method:

1. Create a String named courseName with the value "Java Development".
2. Create an int named completedLessons with the value 4.
3. Increase completedLessons by one.
4. Create a boolean named courseComplete with the value false.
5. Print all three variables.

Before running your code, predict the value that completedLessons will print.`,
  practiceSolution: `String courseName = "Java Development";
int completedLessons = 4;

completedLessons = completedLessons + 1;

boolean courseComplete = false;

System.out.println(courseName);
System.out.println(completedLessons);
System.out.println(courseComplete);

// Output:
// Java Development
// 5
// false`,
  practiceQuestions: [
    {
      id: 'variable-purpose',
      prompt: 'What is a variable used for?',
      options: [
        { id: 'delete', text: 'Automatically deleting code that is no longer needed.' },
        { id: 'store', text: 'Giving a name to a value the program uses.' },
        { id: 'compile', text: 'Turning every statement into a separate program.' },
        { id: 'stop', text: 'Stopping the program whenever a value changes.' },
      ],
      correctOptionId: 'store',
    },
    {
      id: 'boolean-values',
      prompt: 'Can a boolean variable hold true or false?',
      options: [
        { id: 'yes', text: 'Yes. Those are the two boolean values.' },
        { id: 'no', text: 'No. A boolean stores any whole number.' },
      ],
      correctOptionId: 'yes',
    },
    {
      id: 'increment-result',
      prompt: 'completedLessons starts at 4. After completedLessons = completedLessons + 1;, what value does it hold?',
      options: [
        { id: 'three', text: '3' },
        { id: 'four', text: '4' },
        { id: 'five', text: '5' },
        { id: 'forty-one', text: '41' },
        { id: 'error', text: 'The assignment always causes an error.' },
      ],
      correctOptionId: 'five',
    },
  ],
};
