interface ButtonProps {
    label: string,
    disabled?: boolean,
    type: 'button' | 'submit' | 'reset',
    onClick?: () => void,
}

function Button({label, disabled = false, type, onClick}: ButtonProps) {
return (
<button type={ type } disabled={disabled} onClick={ onClick } className="text-white border-2 bg-[#006494] rounded-xl py-2 p-3 enabled:hover:bg-white enabled:hover:text-[#00A6FB] enabled:hover:border-2 enabled:hover:cursor-pointer disabled:bg-gray-500 disabled:hover:cursor-not-allowed">{ label }</button>
    )
}

export default Button;