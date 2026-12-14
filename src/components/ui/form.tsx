"use client";

import * as React from "react";
import * as Slot from "@radix-ui/react-slot";
import { Controller, ControllerRenderProps, useFormContext } from "react-hook-form";
import { cn } from "@/lib/utils";

const Form = React.forwardRef<HTMLFormElement, React.ComponentPropsWithoutRef<"form">>(
  ({ children, ...props }, ref) => {
    return <form ref={ref} {...props}>{children}</form>;
  }
);
Form.displayName = "Form";

type FormFieldContextValue = {
  name: string;
};

const FormFieldContext = React.createContext<FormFieldContextValue | null>(null);

interface FormFieldProps {
  name: string;
  control: any;
  children?: (props: { field: ControllerRenderProps<any>; fieldState: any; formState: any }) => React.ReactNode;
  render?: (props: { field: ControllerRenderProps<any>; fieldState: any; formState: any }) => React.ReactNode;
  rules?: any;
  defaultValue?: any;
}

function FormField({
  name,
  control,
  children,
  render,
  rules,
  defaultValue,
}: FormFieldProps) {
  return (
    <FormFieldContext.Provider value={{ name }}>
      <Controller name={name} control={control} rules={rules} defaultValue={defaultValue} render={(render ?? children) as any} />
    </FormFieldContext.Provider>
  );
}

type FormItemContextValue = {
  id: string;
};

const FormItemContext = React.createContext<FormItemContextValue | null>(null);

interface FormItemProps extends React.HTMLAttributes<HTMLDivElement> {}

const FormItem = React.forwardRef<HTMLDivElement, FormItemProps>(
  ({ className, ...props }, ref) => {
    const id = React.useId();
    return (
      <FormItemContext.Provider value={{ id }}>
        <div ref={ref} className={cn("space-y-2", className)} {...props} />
      </FormItemContext.Provider>
    );
  }
);
FormItem.displayName = "FormItem";

interface FormLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

const FormLabel = React.forwardRef<HTMLLabelElement, FormLabelProps>(
  ({ className, ...props }, ref) => {
    const context = React.useContext(FormItemContext);
    const id = context?.id;
    return (
      <label ref={ref} className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70", className)} htmlFor={id} {...props} />
    );
  }
);
FormLabel.displayName = "FormLabel";

interface FormControlProps extends React.ComponentPropsWithoutRef<typeof Slot.Slot> {}

const FormControl = React.forwardRef<React.ElementRef<typeof Slot.Slot>, FormControlProps>(
  ({ className, ...props }, ref) => {
    const context = React.useContext(FormFieldContext);
    const field = context ? { ...context, onChange: () => {}, onBlur: () => {}, name: context.name, value: "", ref: () => {} } as any : undefined;
    return (
      <Slot.Slot ref={ref} className={cn("focus:ring-2 focus:ring-ring focus:ring-offset-2", className)} {...field} {...props} />
    );
  }
);
FormControl.displayName = "FormControl";

interface FormDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

const FormDescription = React.forwardRef<HTMLParagraphElement, FormDescriptionProps>(
  ({ className, ...props }, ref) => {
    const context = React.useContext(FormItemContext);
    const id = context?.id;
    return (
      <p ref={ref} id={id ? `${id}-description` : undefined} className={cn("text-sm text-muted-foreground", className)} {...props} />
    );
  }
);
FormDescription.displayName = "FormDescription";

interface FormMessageProps extends React.HTMLAttributes<HTMLParagraphElement> {}

const FormMessage = React.forwardRef<HTMLParagraphElement, FormMessageProps>(
  ({ className, children, ...props }, ref) => {
    const context = React.useContext(FormFieldContext);
    const { formState } = useFormContext();
    const name = context?.name;
    const error = name ? formState.errors[name] : undefined;
    const message = error?.message;

    if (!message) {
      return null;
    }

    return (
      <p ref={ref} className={cn("text-sm font-medium text-destructive", className)} {...props}>
        {children ?? String(message)}
      </p>
    );
  }
);
FormMessage.displayName = "FormMessage";

export { useFormContext, Form, FormItem, FormLabel, FormControl, FormDescription, FormMessage, FormField };