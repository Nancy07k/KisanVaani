import WeatherCard from '../components/WeatherCard';

export default function Weather({ language, weatherData, onWeatherLoaded }) {
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <WeatherCard
        language={language}
        weatherData={weatherData}
        onWeatherLoaded={onWeatherLoaded}
      />
    </div>
  );
}
