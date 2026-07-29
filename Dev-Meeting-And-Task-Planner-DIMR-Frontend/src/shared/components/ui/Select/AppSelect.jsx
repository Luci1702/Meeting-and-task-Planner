import React, {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react';

const getOptionEntries = (children) =>
  Children.toArray(children)
    .filter((child) => isValidElement(child) && child.type === 'option')
    .map((child) => ({
      value: String(child.props.value ?? ''),
      label: child.props.children,
      disabled: Boolean(child.props.disabled)
    }));

const getInitialValue = (children, value, defaultValue) => {
  if (value !== undefined && value !== null) {
    return String(value);
  }

  if (defaultValue !== undefined && defaultValue !== null) {
    return String(defaultValue);
  }

  const selectedChild = Children.toArray(children).find(
    (child) => isValidElement(child) && child.type === 'option' && child.props.selected
  );

  if (selectedChild && isValidElement(selectedChild)) {
    return String(selectedChild.props.value ?? '');
  }

  const firstOption = Children.toArray(children).find(
    (child) => isValidElement(child) && child.type === 'option'
  );

  return firstOption && isValidElement(firstOption) ? String(firstOption.props.value ?? '') : '';
};

const AppSelect = forwardRef(({ className = '', invalid = false, children, onChange, onBlur, name, value, defaultValue, disabled, ...props }, ref) => {
  const classes = ['app-select', invalid ? 'app-input-invalid' : '', className].filter(Boolean).join(' ');
  const nativeSelectRef = useRef(null);
  const mobileSelectRef = useRef(null);
  const wrapperRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedValue, setSelectedValue] = useState(getInitialValue(children, value, defaultValue));
  const options = useMemo(() => getOptionEntries(children), [children]);

  useImperativeHandle(ref, () => nativeSelectRef.current);

  useEffect(() => {
    if (value !== undefined && value !== null) {
      setSelectedValue(String(value));
    }
  }, [value]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleResize = () => {
      setIsOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('resize', handleResize);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const selectedOption = options.find((option) => option.value === String(selectedValue));
  const selectedLabel = selectedOption?.label ?? options[0]?.label ?? '';

  const emitChange = (nextValue) => {
    setSelectedValue(nextValue);
    setIsOpen(false);

    if (nativeSelectRef.current) {
      nativeSelectRef.current.value = nextValue;
    }

    if (typeof onChange === 'function') {
      onChange({
        target: { name, value: nextValue },
        currentTarget: { name, value: nextValue },
        type: 'change'
      });
    }
  };

  const handleNativeChange = (event) => {
    setSelectedValue(String(event.target.value));
    if (typeof onChange === 'function') {
      onChange(event);
    }
  };

  const nativeChildren = Children.map(children, (child) => {
    if (!isValidElement(child) || child.type !== 'option') {
      return child;
    }

    return cloneElement(child, {
      selected: undefined
    });
  });

  return (
    <div ref={wrapperRef} className="app-select-mobile">
      <select
        ref={nativeSelectRef}
        className={`${classes} app-select-mobile__native`}
        name={name}
        value={selectedValue}
        defaultValue={undefined}
        disabled={disabled}
        onChange={handleNativeChange}
        onBlur={onBlur}
        {...props}
      >
        {nativeChildren}
      </select>

      <div className="app-select-mobile__custom">
        <button
          ref={mobileSelectRef}
          type="button"
          className={`${classes} app-select-mobile__trigger ${isOpen ? 'app-select-mobile__trigger--open' : ''}`}
          onClick={() => !disabled && setIsOpen((current) => !current)}
          onBlur={onBlur}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <span className="app-select-mobile__label">{selectedLabel}</span>
        </button>

        {isOpen ? (
          <div className="app-select-mobile__menu" role="listbox">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`app-select-mobile__option ${option.value === String(selectedValue) ? 'app-select-mobile__option--selected' : ''}`}
                onClick={() => !option.disabled && emitChange(option.value)}
                disabled={option.disabled}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
});

AppSelect.displayName = 'AppSelect';

export default AppSelect;
