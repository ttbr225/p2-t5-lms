interface ButtonProps {
    label: string,
    disabled?: boolean,
    type: 'button' | 'submit' | 'reset',
    onClick?: () => void,
}

function Button({label, disabled = false, type, onClick}: ButtonProps) {
return (
<button type={ type } disabled={disabled} onClick={ onClick } className="text-white border-2 bg-[#006494] rounded-xl py-2 p-3 hover:bg-white hover:text-[#00A6FB] hover:border-2">{ label }</button>
    )
}

export default Button;