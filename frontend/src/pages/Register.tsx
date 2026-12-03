
import { useState } from "react";
import Input from "../components/Input";
import Button from "../components/Button";
import Logo from "../assets/LMS.png";
import { Link } from "react-router";
import RadioButton from "../components/RadioButton";

function Register() {
    const [email, setEmail] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [password, setPassword] = useState('');
    const [verifyPassword, setVerifyPassword] = useState('');
    const [role, setRole] = useState('');

    const question = "Which best describes you?";
    const choices = ["Student", "Teacher"];


    return (
        <div className="min-h-screen w-full flex justify-center items-center py-8">

            <div className="hidden md:flex flex-col justify-center w-1/2 lg:w-1/4 bg-linear-to-br from-[#00A6FB] to-[#003554] h-167.5 px-15 py-10 rounded-l-2xl text-white text-center shadow-[0_10px_30px_rgba(5,25,35,0.15)]">
                <h1 className="text-4xl font-semibold hidden lg:block">Join Us!</h1>
                <img src={Logo} alt="logo" className="w-32 h-32 object-contain mx-auto" />
                <p className="text-gray-100">
                    Create your account to access your classes, track your progress, and begin your learning journey.
                </p>
                <p className="text-gray-100 my-5">
                    Learn more about LMS <a className="underline" href="https://github.com/ttbr225/p2-t5-lms">Here</a>
                </p>
            </div>
            <form className="flex flex-col justify-center gap-3 w-full md:w-1/2 lg:w-1/4 h-167.5 px-10 py-10 rounded-2xl md:rounded-l-none bg-white shadow-[0_10px_30px_rgba(5,25,35,0.15)]">
                <div className="flex flex-col gap-y-2">
                    <h1 className="text-4xl font-semibold text-[#051923] text-center">Register</h1>
                    <p className="text-[#003554] text-center">Enter your credentials below.</p>
                </div>
                <div className="flex flex-col gap-y-4">
                    <Input label="Email" value={email} type="email" onChange={setEmail} />
                    <Input label="First Name" value={firstName} type="text" onChange={setFirstName} />
                    <Input label="Last Name" value={lastName} type="text" onChange={setLastName} />
                    <Input label="Password" value={password} type="password" onChange={setPassword} />
                    <Input label="Verify Password" value={verifyPassword} type="password" onChange={setVerifyPassword} />
                    <RadioButton choices={choices} question={question} value={role} onChange={setRole} />
                    <p className="text-sm text-center text-[#003554]">
                        Already have an account? <Link className="text-blue-600 underline" to="/Login">Login</Link>
                    </p>
                    <Button label="Register" type="submit" />
                </div>
            </form>
        </div>
    );
}

export default Register;
