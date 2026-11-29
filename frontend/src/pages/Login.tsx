import { useState } from "react";
import Input from "../components/Input";
import Button from "../components/Button";

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    return (
        <div className="h-screen w-full flex justify-center items-center">
            <div className="inline w-1/4 bg-[#00A6FB] h-1/2 p-5 rounded-bl-2xl rounded-tl-2xl">
                <h1 className="text-4xl">Welcome back!</h1>
                <p>We're glad to have you back. Sign in to access your classes, track your progress, and continue your learning journey.</p>
            </div>
            <form className="inline w-1/4 h-1/2 p-5 rounded-br-2xl rounded-tr-2xl bg-white">
                <h1>Login</h1>
                <p>Enter your credentials below.</p>
                <Input label="Email" value={email} onChange={setEmail} type="email" />
                <Input label="Password" value={password} onChange={setPassword} type="password" />
                <Button label="Login" type="submit" />
            </form>
        </div>
    )
}

export default Login;