import { Container } from '@/components/container';
import { Input } from '@/components/input';
import { Modal } from '@/components/modal';
import { OAuthButton } from '@/components/oauth-button';
import { PressableAnimated } from '@/components/pressable-animated';
import { TextAnimated } from '@/components/text-animated';
import { TextGradient } from '@/components/text-gradient';
import { COLORS } from '@/constants/colors';
import { EMAIL_FORMAT_ERROR, EMAIL_LENGTH_ERROR, PASSWORD_LENGTH_ERROR } from '@/constants/errors';
import { APP_NAME } from '@/constants/names';
import { AUTH_STORE, DEVICE_STORE } from '@/constants/secure-store';
import { useDatabase } from '@/hooks/database/use-database';
import { useSessions } from '@/hooks/database/use-sessions';
import { useUsers } from '@/hooks/database/use-users';
import { useTheme } from '@/hooks/use-theme';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/axios';
import { AuthType } from '@/types/auth';
import { DeviceType } from '@/types/database/session';
import { AUTH_PROVIDER, UserType } from '@/types/database/user';
import { ApiError } from '@/types/errors';
import { formatName } from '@/utils/tools';
import { Entypo, FontAwesome6, Fontisto } from '@expo/vector-icons';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import clsx from 'clsx';
import * as Device from "expo-device";
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useRouter } from 'expo-router';
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { memo, useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Platform, Pressable, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, FadeOutDown } from 'react-native-reanimated';

interface Props {
  checked: boolean;
  onCheckButtonPress: () => void;
}

const Condition = memo(({ checked, onCheckButtonPress }: Props) => {
  const { t } = useTranslation();

  const onOpenTermsAndConditions = useCallback(async () => {
    const url = process.env.EXPO_PUBLIC_WEBSITE_URL!;

    await WebBrowser.openBrowserAsync(url);
  }, []);

  return (
    <View className="w-full flex flex-row items-center gap-5 px-3 mt-5">
      <PressableAnimated
        scale={.95}
        onPress={() => onCheckButtonPress()}
        className="size-[30px] dark:bg-black bg-white rounded-[10px]"
      >
        <View className={clsx(
          "size-full flex justify-center items-center rounded-lg border dark:border-white/10 border-black/10",
          checked ? "bg-emerald-500" : " dark:bg-white/10 bg-white",
        )}>
          {
            checked && (
              <Animated.View
                entering={
                  FadeIn
                    .duration(300)
                    .easing(Easing.inOut(Easing.quad))
                }
                exiting={
                  FadeOut
                    .duration(300)
                    .easing(Easing.inOut(Easing.quad))
                }
              >
                <Entypo
                  name='check'
                  size={22}
                  color="rgba(0, 0, 0, .8)"
                />
              </Animated.View>
            )
          }
        </View>
      </PressableAnimated>

      <View className="max-w-[85%] flex flex-row flex-wrap items-center">
        <TextAnimated>
          <Text>
            {t("register_item_6")}
          </Text>
        </TextAnimated>

        <Pressable onPress={onOpenTermsAndConditions}>
          <Text className="text-emerald-500 font-medium mx-[4px]">
            {t("register_item_7")}
          </Text>
        </Pressable>

        <View>
          <TextAnimated>
            {t("register_item_8")}
          </TextAnimated>
        </View>

        <Pressable onPress={onOpenTermsAndConditions}>
          <Text className="text-emerald-500 font-medium mx-[4px]">
            {t("register_item_9")}
          </Text>
        </Pressable>

        <View>
          <TextAnimated>
            {t("register_item_10", { name: APP_NAME })}.
          </TextAnimated>
        </View>
      </View>
    </View>
  );
});

export default function Register() {
  const initialInputsValues = {
    email: "",
    password: "",
  };
  const [inputsValues, setInputsValues] = useState<typeof initialInputsValues>(initialInputsValues);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState<boolean>(false);
  const [with0Auth, setWith0Auth] = useState<boolean>(true);
  const router = useRouter();
  const loadingRef = useRef<boolean>(false);
  const { setToast } = useToast();
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const [modalActive, setModalActive] = useState<boolean>(false);
  const [checked, setChecked] = useState<boolean>(false);
  const { db } = useDatabase(db);
  const { createUser } = useUsers(db);
  const { createSession } = useSessions(db);

  const finalize = useCallback(async (data: AuthType & Pick<UserType, "provider"> & {
    idDevice: string;
  }) => {
    await createUser({
      idUser: data.user.id,
      email: data.user.email,
      photo: data.user.photo,
      provider: data.provider,
    });

    await createSession({
      idUser: data.user.id,
      idDevice: data.idDevice,
      deviceName: formatName(Device.deviceName ?? ""),
      deviceBrand: formatName(Device.brand ?? ""),
      deviceType: Platform.OS.toUpperCase() as DeviceType,
      deviceModel: Device.modelName ?? "",
    });

    const { idDevice, provider, ...rest } = data;

    await SecureStore.setItemAsync(AUTH_STORE, JSON.stringify({ ...rest }));
    await SecureStore.setItemAsync(DEVICE_STORE, idDevice);

    router.replace({
      pathname: "/onboarding",
    });
  }, []);

  const handle0AuthSignIn = useCallback(async (provider: AUTH_PROVIDER) => {
    if (loadingRef.current || !checked) return;
    try {
      setLoading(true);
      loadingRef.current = true;

      await GoogleSignin.signOut();
      const { data: authData, type } = await GoogleSignin.signIn();

      if (type == "cancelled") {
        setLoading(false);
        loadingRef.current = false;
        setToast(t("auth_canceled"), "error");

        return;
      }
      else if (!authData.user?.email) {
        setLoading(false);
        loadingRef.current = false;
        setToast(t("auth_error"), "error");

        return;
      }

      const { data } = await api.post("/auth/oauth-register", {
        email: authData.user.email,
        photo: authData.user.photo ?? null,
        deviceName: Device.deviceName,
        deviceBrand: Device.brand,
        deviceType: Platform.OS.toUpperCase(),
        deviceModel: Device.modelName,
        provider: provider,
      });

      await finalize({
        ...data,
        provider,
      });
    }
    catch (e) {
      const { status } = e as ApiError;

      if (status == 409) {
        setToast(t("register_conflict"), "error", 5000);
      }
      else {
        setToast(t("error"), "error");
      }
    }
    finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [i18n.language, setToast, checked]);

  const handleRegister = useCallback(async () => {
    if (loadingRef.current || !checked) return;

    if (inputsValues.email.trim().length == 0) {
      emailRef.current?.focus();
      return;
    }
    else if (inputsValues.password.trim().length == 0) {
      passwordRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      loadingRef.current = true;

      const { data } = await api.post("/auth/register", {
        email: inputsValues.email,
        password: inputsValues.password,
        deviceName: Device.deviceName,
        deviceBrand: Device.brand,
        deviceType: Platform.OS.toUpperCase(),
        deviceModel: Device.modelName,
      });

      await finalize(data);
    }
    catch (e) {
      const { status, data } = e as ApiError;

      if (status == 409) {
        setToast(t("register_conflict"), "error", 5000);
      }
      else if (status == 400 && data.message && Array.isArray(data.message)) {
        const messages = data.message as Array<string>;

        if (messages.includes(EMAIL_LENGTH_ERROR)) {
          setToast(t("register_error_email_length"), "error", 5000);
          emailRef.current?.focus();
        }
        else if (messages.includes(EMAIL_FORMAT_ERROR)) {
          setToast(t("register_error_email_format"), "error", 5000);
          emailRef.current?.focus();
        }
        else if (messages.includes(PASSWORD_LENGTH_ERROR)) {
          setToast(t("register_error_password_length"), "error", 5000);
          passwordRef.current?.focus();
        }
        else {
          setToast(t("error"), "error");
        }
      }
      else {
        setToast(t("error"), "error");
      }
    }
    finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [i18n.language, inputsValues, setToast, checked]);

  return (
    <Container
      centerX
      safeArea={false}
    >

      {/* Back button */}

      <View
        style={{
          transform: [
            {
              translateX: 15,
            },
            {
              translateY: 40,
            },
          ]
        }}
        className="absolute left-0 top-0 dark:bg-black bg-white rounded-full z-[10]"
      >
        <View
          style={{
            transform: [
              {
                translateY: 8,
              },
            ],
            filter: "blur(5px)",
          }}
          className="absolute size-full dark:bg-black/50 bg-black/30 rounded-full"
        />

        <PressableAnimated
          scale={.95}
          onPress={() => router.dismissTo({
            pathname: "/",
          })}
          className="size-[50px] flex justify-center items-center dark:bg-white/10 bg-white rounded-full border-2 dark:border-white/5 border-black/5"
        >
          <Entypo
            name="chevron-left"
            size={25}
            color={theme == "dark" ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)"}
          />
        </PressableAnimated>
      </View>

      {/* Banner */}

      <View className="absolute w-full pointer-events-none">
        <Image
          source={theme == "dark" ?
            require("../assets/images/calendar-dark-transparent.png")
            :
            require("../assets/images/calendar-light-transparent.png")
          }
          style={{
            width: screenWidth,
            height: screenHeight * .4,
          }}
        />
      </View>

      <KeyboardAwareScrollView
        showsVerticalScrollIndicator={false}
        bottomOffset={15}
        className="w-full"
        contentContainerClassName="px-3 pb-[60px]"
      >
        {/* Section 1 */}

        <View
          style={{
            marginTop: screenHeight * .25
          }}
          className="w-full flex items-center gap-3 px-5"
        >
          <TextAnimated className="text-3xl font-extrabold text-center">
            {t("register_item_1", { name: APP_NAME })}
          </TextAnimated>

          <TextAnimated className="text-lg text-center">
            {t("register_item_2")}
          </TextAnimated>
        </View>

        {/* 0Auth */}

        {
          with0Auth && (
            <Animated.View
              entering={FadeInDown
                .duration(300)
                .easing(Easing.inOut(Easing.quad))
              }
              exiting={FadeOutDown
                .duration(300)
                .easing(Easing.inOut(Easing.quad))
              }
              className="w-full flex items-center mt-5"
            >
              <View className="sm:w-[500px] w-full flex items-center">
                <View className="sm:w-[400px] w-full flex items-center gap-5 px-10">

                  {/* Google */}

                  <View className={clsx(
                    "my-5",
                    !checked && "opacity-50 pointer-events-none"
                  )}>
                    <OAuthButton
                      name="Google"
                      icon="google"
                      loading={loading}
                      onPress={() => handle0AuthSignIn(AUTH_PROVIDER.GOOGLE)}
                    />
                  </View>
                </View>

                <Condition
                  checked={checked}
                  onCheckButtonPress={() => setChecked(prev => !prev)}
                />

                <View className="w-full flex flex-row justify-between items-center mt-8 px-3">
                  <LinearGradient
                    colors={theme == "dark" ?
                      ["rgba(0, 0, 0, 1)", COLORS.emerald[700]]
                      :
                      ["rgba(255, 255, 255, 1)", COLORS.emerald[500]]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    locations={[.3, .8]}
                    className="w-[40%] h-[2px]"
                  >
                    <LinearGradient
                      colors={theme == "dark" ?
                        ["rgba(255, 255, 255, .1)", COLORS.emerald[700]]
                        :
                        ["rgba(0, 0, 0, .2)", COLORS.emerald[500]]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      locations={[.3, .8]}
                      className="size-full"
                    />
                  </LinearGradient>

                  <View className="w-[20%] px-2">
                    <TextAnimated
                      numberOfLines={1}
                      ellipsizeMode="clip"
                      className="text-lg text-center"
                    >
                      {t("auth_item_2")}
                    </TextAnimated>
                  </View>

                  <LinearGradient
                    colors={theme == "dark" ?
                      ["rgba(0, 0, 0, 1)", COLORS.emerald[700]]
                      :
                      ["rgba(255, 255, 255, 1)", COLORS.emerald[500]]
                    }
                    start={{ x: 1, y: 0 }}
                    end={{ x: 0, y: 0 }}
                    locations={[.3, .8]}
                    className="w-[40%] h-[2px]"
                  >
                    <LinearGradient
                      colors={theme == "dark" ?
                        ["rgba(255, 255, 255, .1)", COLORS.emerald[700]]
                        :
                        ["rgba(0, 0, 0, .2)", COLORS.emerald[500]]
                      }
                      start={{ x: 1, y: 0 }}
                      end={{ x: 0, y: 0 }}
                      locations={[.3, .8]}
                      className="size-full"
                    />
                  </LinearGradient>
                </View>

                <View className="w-full flex flex-row justify-center px-3 mt-8">
                  <PressableAnimated
                    scale={.95}
                    onPress={() => setWith0Auth(false)}
                  >
                    <TextGradient
                      colors={[theme == "dark" ? "rgba(255, 255, 255, .8)" : "rgba(0, 0, 0, .8)", COLORS.emerald[500]]}
                      className="text-xl font-bold tracking-widest"
                    >
                      {t("auth_item_3")}
                    </TextGradient>
                  </PressableAnimated>
                </View>
              </View>
            </Animated.View>
          )
        }

        {/* Email and password */}

        {
          !with0Auth && (
            <Animated.View
              entering={FadeInDown
                .duration(300)
                .easing(Easing.inOut(Easing.quad))
              }
              exiting={FadeOutDown
                .duration(300)
                .easing(Easing.inOut(Easing.quad))
              }
              className="w-full flex items-center"
            >
              <View className="sm:w-[500px] w-full flex items-center">
                <View className="w-full">
                  <Input
                    ref={emailRef}
                    label={(t("register_email"))}
                    placeholder="email@example.com"
                    autoCapitalize="none"
                    value={inputsValues.email}
                    onChangeText={(e) => setInputsValues(prev => ({
                      ...prev,
                      email: e,
                    }))}
                    icon={(
                      <View
                        style={{
                          transform: [
                            {
                              translateX: 15,
                            },
                            {
                              translateY: 45,
                            },
                          ]
                        }}
                        className="absolute left-0 top-0 pointer-events-none"
                      >
                        <FontAwesome6
                          name="envelope-open-text"
                          size={22}
                          color={theme == "dark" ? "rgba(255, 255, 255, .6)" : "rgba(0, 0, 0, .6)"}
                        />
                      </View>
                    )}
                  />
                </View>

                <View className="w-full mt-5">
                  <Input
                    ref={passwordRef}
                    label={(t("register_password"))}
                    placeholder="• • • • • • • •"
                    value={inputsValues.password}
                    onChangeText={(e) => setInputsValues(prev => ({
                      ...prev,
                      password: e,
                    }))}
                    eye
                    icon={(
                      <View
                        style={{
                          transform: [
                            {
                              translateX: 15,
                            },
                            {
                              translateY: 45,
                            },
                          ]
                        }}
                        className="absolute left-0 top-0 pointer-events-none"
                      >
                        <Fontisto
                          name="locked"
                          size={22}
                          color={theme == "dark" ? "rgba(255, 255, 255, .6)" : "rgba(0, 0, 0, .6)"}
                        />
                      </View>
                    )}
                  />
                </View>

                <View className="w-full px-3 mt-5">
                  <TextAnimated className="text-lg tracking-wider">
                    <Text>
                      {t("register_item_5")} :
                    </Text>
                    &nbsp;
                    <Text
                      numberOfLines={1}
                      className={clsx(
                        "text-xl font-bold",
                        inputsValues.password.length < 8 ? "text-amber-500" : "text-emerald-500",
                      )}
                    >
                      {inputsValues.password.length}
                    </Text>
                  </TextAnimated>
                </View>

                <Condition
                  checked={checked}
                  onCheckButtonPress={() => setChecked(prev => !prev)}
                />

                <View className="w-full flex flex-row justify-center mt-10 mb-3">
                  <View className="sm:w-[500px] w-full flex flex-row justify-center gap-3 px-3">
                    <PressableAnimated
                      scale={.95}
                      disabled={loading}
                      onPress={() => setWith0Auth(true)}
                      className={clsx(
                        "w-[35%] h-[50px] rounded-2xl dark:bg-black bg-white",
                        loading && "opacity-50",
                      )}
                    >
                      <View className="w-full h-full flex justify-center items-center dark:bg-white/10 bg-black/80 px-3 rounded-2xl border dark:border-white/5 border-white/5">
                        {
                          loading ?
                            (
                              <ActivityIndicator
                                size={30}
                                color="rgba(255, 255, 255, .8)"
                              />
                            )
                            :
                            (
                              <Text
                                numberOfLines={1}
                                ellipsizeMode="clip"
                                className="text-2xl text-white/80 font-medium"
                              >
                                {t("auth_item_4")}
                              </Text>
                            )
                        }
                      </View>
                    </PressableAnimated>

                    <PressableAnimated
                      scale={.95}
                      disabled={loading || !checked}
                      onPress={handleRegister}
                      className={clsx(
                        "w-[60%] h-[50px] flex justify-center items-center bg-emerald-500 rounded-2xl px-3",
                        (loading || !checked) && "opacity-50",
                      )}
                    >
                      {
                        loading ?
                          (
                            <ActivityIndicator
                              size={30}
                              color="black"
                            />
                          )
                          :
                          (
                            <Text
                              numberOfLines={1}
                              ellipsizeMode="clip"
                              className="text-2xl text-black/80 font-extrabold"
                            >
                              {t("register_submit")}
                            </Text>
                          )
                      }
                    </PressableAnimated>
                  </View>
                </View>
              </View>
            </Animated.View>
          )
        }

        <View className="w-full flex flex-row justify-center px-3 mt-5">
          <TextAnimated className="text-lg">
            {t("register_item_3")}
            &nbsp;
            <Link href={{
              pathname: "/",
            }} replace>
              <Text className="text-emerald-500">
                {t("register_item_4")}
              </Text>
            </Link>
          </TextAnimated>
        </View>
      </KeyboardAwareScrollView>

      <LinearGradient
        colors={theme == "dark" ?
          ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .5)", "rgba(0, 0, 0, 0)"]
          :
          ["rgba(255, 255, 255, 1)", "rgba(255, 255, 255, .9)", "rgba(255, 255, 255, 0)"]
        }
        start={{ x: 0, y: 1 }}
        end={{ x: 0, y: 0 }}
        locations={[0, .6, 1]}
        style={{
          transform: [
            {
              translateY: 2,
            }
          ]
        }}
        className="absolute left-0 bottom-0 w-full h-[60px]"
      >
        <LinearGradient
          colors={theme == "dark" ?
            ["rgba(0, 0, 0, 1)", "rgba(0, 0, 0, .5)", "rgba(0, 0, 0, 0)"]
            :
            ["rgba(0, 0, 0, .05)", "rgba(0, 0, 0, .05)", "rgba(0, 0, 0, 0)"]
          }
          start={{ x: 0, y: 1 }}
          end={{ x: 0, y: 0 }}
          locations={[0, .6, 1]}
          className="size-full"
        />
      </LinearGradient>

      {/* Modal */}

      <Modal
        active={modalActive}
        onClose={() => setModalActive(false)}
        dragHandlerContainerBackground={theme == "dark" ? "rgba(255, 255, 255, .1)" : "rgba(255, 255, 255, 1)"}
        dragHandlerBackground={theme == "dark" ? "rgba(255, 255, 255, .2)" : "rgba(0, 0, 0, .2)"}
        backdropBackground={theme == "dark" ? "rgba(0, 0, 0, .4)" : "rgba(0, 0, 0, .2)"}
        animationDuration={500}
        closeAnimationDuration={500}
        height={screenHeight * .7}
        className="dark:bg-black bg-white"
        contentContainerClassName="w-full min-h-full dark:bg-white/10 bg-white py-[50px]"
      >
        <View className="w-full px-3">
          <TextAnimated className="text-lg">
            {t("register_item_8", {
              appName: APP_NAME,
              lastUpdated: "Nov, 2026",
              developerName: "Youmbi Le-duc",
              email: "youmsdeveloper@gmail.com",
              website: "youmsfolio.vercel.app",
            })}
          </TextAnimated>
        </View>
      </Modal>
    </Container>
  );
}
