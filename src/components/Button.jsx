import React from 'react';
import Icon from './Icon';
import { sounds } from '../utils/audio';

/**
 * The one button. Every clickable control in the game goes through this, so
 * height, radius, type, focus ring and press feel are identical everywhere.
 *
 * variant: primary | secondary | ghost | quiet     size: sm | md | lg
 * `iconOnly` renders a square button and needs `label` for screen readers.
 */
const Button = ({
  variant = 'secondary',
  size = 'md',
  icon,
  iconOnly = false,
  label,
  className = '',
  children,
  onClick,
  silent = false,
  ...rest
}) => {
  const classes = ['btn', `btn--${variant}`, `btn--${size}`, iconOnly ? 'btn--icon' : '', className]
    .filter(Boolean)
    .join(' ');

  const handleClick = (event) => {
    if (!silent) sounds.click();
    if (onClick) onClick(event);
  };

  return (
    <button
      type="button"
      className={classes}
      onClick={handleClick}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 22 : 18} />}
      {!iconOnly && children !== undefined && <span className="btn__label">{children}</span>}
    </button>
  );
};

export default Button;
