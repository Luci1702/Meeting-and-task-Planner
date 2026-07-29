import React from 'react';

const EMBLEM_URL = '/logo.png';

const GovPlannerLogo = ({
  className = '',
  textClassName = '',
  emblemClassName = 'h-8',
  emblemImageClassName = '',
  gapClassName = 'gap-3',
  imageWrapperClassName = '',
  titleClassName = '',
  subtitleClassName = '',
  stacked = false,
  showText = true,
  white = false,
  centered = false,
  emblemSrc = '/logo.png',
  invertImage = null,
}) => {
  const shouldInvert = invertImage !== null ? invertImage : white;
  const finalEmblemImageClass = `${shouldInvert ? 'brightness-0 invert' : ''} ${emblemImageClassName}`;
  const finalTitleClass = `${white ? 'text-white' : ''} ${titleClassName}`;
  const finalSubtitleClass = `${white ? 'text-white opacity-90' : ''} ${subtitleClassName}`;

  const rootClasses = `d-flex ${stacked ? 'flex-column' : 'align-items-center'} ${centered ? 'justify-content-center' : ''} ${gapClassName} ${className}`;

  return (
    <div className={rootClasses}>
      <div className={`${imageWrapperClassName}`}>
        <img
          src={emblemSrc}
          alt="App logo"
          className={`img-fluid object-fit-contain ${emblemClassName} ${finalEmblemImageClass}`}
        />
      </div>
      {showText && (

        <div className={`d-flex flex-column justify-content-center flex-grow-1 ${textClassName}`}>
          <p className={`fw-bold mb-0 ${finalTitleClass}`} style={{ color: white ? '#fff' : '#004a99' }}>जिल्हाधिकारी कार्यालय,लातूर</p>
          <p className={`fw-bold mb-0 ${finalSubtitleClass}`} style={{ color: white ? 'rgba(255,255,255,0.9)' : '#004a99' }}>
            COLLECTOR OFFICE,LATUR

          </p>
        </div>
      )}
    </div>
  );
};

export default GovPlannerLogo;
