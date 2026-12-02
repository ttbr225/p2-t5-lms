import { useState } from "react";
import Input from "../components/Input";
import Button from "../components/Button";
import Logo from "../assets/LMS.png";
import { Link } from "react-router";

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    return (
        <div className="h-screen w-full flex justify-center items-center">
            <div className="flex flex-col justify-center w-1/4 bg-linear-to-br from-[#00A6FB] to-[#003554] h-2/3 px-15 py-10 rounded-bl-2xl rounded-tl-2xl text-white text-center shadow-[0_10px_30px_rgba(5,25,35,0.15)] xs:visible">
                <h1 className="text-4xl font-semibold">Welcome back!</h1>
                <img src={Logo} alt="logo" className="w-32 h-32 object-contain mx-auto" />
                <p className="text-gray-100">We're glad to have you back. Sign in to access your classes, track your progress, and continue your learning journey.</p>
                <p className="text-gray-100 my-5">Learn more about LMS <a className="underline" href="https://github.com/ttbr225/p2-t5-lms">Here</a></p>
            </div>
            <form className="flex flex-col justify-center gap-3 w-1/4 h-2/3 px-10 rounded-br-2xl rounded-tr-2xl bg-white shadow-[0_10px_30px_rgba(5,25,35,0.15)]">
                <div className="flex flex-col gap-y-2">
                    <h1 className="text-4xl font-semibold text-[#051923] text-center">Login</h1>
                    <p className="text-[#003554] text-center">Enter your credentials below.</p>
                </div>
                <div className="flex flex-col gap-y-4">
                    <Input label="Email" value={email} onChange={setEmail} type="email" />
                    <Input label="Password" value={password} onChange={setPassword} type="password" />
                    <p className="text-sm text-center mb-5">Don't have an account? create one <Link className="text-blue-600 underline" to="/Register">Here</Link></p>
                    <Button label="Login" type="submit" />
                </div>
            </form>
        </div>
    )
}

export default Login;